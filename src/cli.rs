use std::{fs, path::Path};

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::{
    AppError,
    auth::AuthStore,
    config::{AppConfig, ConfigIssueSeverity, ProviderConfig},
    control::ControlStore,
    storage::{JsonStore, write_json_file_atomic},
};

#[derive(Debug, Clone, PartialEq, Eq)]
enum Command {
    Serve,
    Help,
    ValidateConfig,
    InspectConfig,
    ProvidersDoctor,
    ExportBackup(String),
    ValidateBackup(String),
    RestoreBackup(String),
}

pub(crate) fn handle(args: Vec<String>) -> Result<bool, AppError> {
    match parse_command(&args)? {
        Command::Serve => Ok(false),
        Command::Help => {
            print_usage();
            Ok(true)
        }
        Command::ValidateConfig => {
            validate_config()?;
            Ok(true)
        }
        Command::InspectConfig => {
            inspect_config()?;
            Ok(true)
        }
        Command::ProvidersDoctor => {
            providers_doctor()?;
            Ok(true)
        }
        Command::ExportBackup(path) => {
            export_backup(&path)?;
            Ok(true)
        }
        Command::ValidateBackup(path) => {
            validate_backup(&path)?;
            Ok(true)
        }
        Command::RestoreBackup(path) => {
            restore_backup(&path)?;
            Ok(true)
        }
    }
}

fn parse_command(args: &[String]) -> Result<Command, AppError> {
    match args {
        [] => Ok(Command::Serve),
        [flag] if flag == "-h" || flag == "--help" => Ok(Command::Help),
        [command, subcommand] if command == "config" && subcommand == "validate" => {
            Ok(Command::ValidateConfig)
        }
        [command, subcommand] if command == "config" && subcommand == "inspect" => {
            Ok(Command::InspectConfig)
        }
        [command, subcommand] if command == "providers" && subcommand == "doctor" => {
            Ok(Command::ProvidersDoctor)
        }
        [command, subcommand, path] if command == "backup" && subcommand == "export" => {
            Ok(Command::ExportBackup(path.clone()))
        }
        [command, subcommand, path] if command == "backup" && subcommand == "validate" => {
            Ok(Command::ValidateBackup(path.clone()))
        }
        [command, subcommand, path, flag]
            if command == "backup" && subcommand == "restore" && flag == "--yes" =>
        {
            Ok(Command::RestoreBackup(path.clone()))
        }
        _ => Err(AppError::InvalidRequest(format!(
            "unknown command `{}`; run `model-gate --help`",
            args.join(" ")
        ))),
    }
}

fn validate_config() -> Result<(), AppError> {
    let config = AppConfig::load()?;
    let issues = config.validation_issues();
    let errors = issues
        .iter()
        .filter(|issue| issue.severity == ConfigIssueSeverity::Error)
        .count();
    let warnings = issues
        .iter()
        .filter(|issue| issue.severity == ConfigIssueSeverity::Warning)
        .count();

    println!("ModelGate configuration");
    println!("  bind: {}", config.bind_addr);
    println!("  default_provider: {}", config.default_provider);
    println!("  providers: {}", config.provider_order.join(", "));
    println!(
        "  auth: {}",
        if config.auth_token.is_some() {
            "enabled"
        } else {
            "disabled"
        }
    );

    for issue in &issues {
        let label = match issue.severity {
            ConfigIssueSeverity::Error => "ERROR",
            ConfigIssueSeverity::Warning => "WARN",
        };
        println!("[{label}] {}", issue.message);
    }

    if errors > 0 {
        return Err(AppError::Config(format!(
            "configuration validation failed with {errors} error(s) and {warnings} warning(s)"
        )));
    }

    println!("ModelGate configuration valid: {warnings} warning(s).");
    Ok(())
}

fn inspect_config() -> Result<(), AppError> {
    let config = AppConfig::load()?;
    let snapshot = redacted_effective_config_json(&config);
    println!("{}", serde_json::to_string_pretty(&snapshot)?);
    Ok(())
}

fn redacted_effective_config_json(config: &AppConfig) -> Value {
    let mut provider_ids = config.providers.keys().cloned().collect::<Vec<_>>();
    provider_ids.sort();

    let providers = provider_ids
        .into_iter()
        .filter_map(|id| {
            config
                .providers
                .get(&id)
                .map(|provider| (id.clone(), redacted_provider_json(provider)))
        })
        .collect::<serde_json::Map<_, _>>();

    let issues = config
        .validation_issues()
        .into_iter()
        .map(|issue| {
            json!({
                "severity": match issue.severity {
                    ConfigIssueSeverity::Error => "error",
                    ConfigIssueSeverity::Warning => "warning",
                },
                "message": issue.message,
            })
        })
        .collect::<Vec<_>>();

    json!({
        "service": "model-gate",
        "server": {
            "bind": config.bind_addr.to_string(),
            "maxRequestBodyBytes": config.max_request_body_bytes,
            "maxConcurrentRequests": config.max_concurrent_requests,
        },
        "auth": {
            "clientToken": if config.auth_token.is_some() { "set" } else { "disabled" },
        },
        "routing": {
            "defaultProvider": config.default_provider,
            "providerOrder": config.provider_order,
            "aliases": config.aliases,
        },
        "providers": providers,
        "validation": {
            "errors": issues
                .iter()
                .filter(|issue| issue.get("severity").and_then(Value::as_str) == Some("error"))
                .count(),
            "warnings": issues
                .iter()
                .filter(|issue| issue.get("severity").and_then(Value::as_str) == Some("warning"))
                .count(),
            "issues": issues,
        },
    })
}

fn redacted_provider_json(provider: &ProviderConfig) -> Value {
    json!({
        "displayName": provider.display_name,
        "protocol": provider.protocol,
        "baseUrl": provider.base_url,
        "apiKeyEnv": provider.api_key_env,
        "apiKey": if provider.api_key.is_some() {
            "set"
        } else if provider.api_key_required {
            "missing"
        } else {
            "notRequired"
        },
        "apiKeyRequired": provider.api_key_required,
        "defaultModel": provider.default_model,
        "models": provider.models,
        "modelPrefixes": provider.model_prefixes,
        "passthroughUnknownModels": provider.passthrough_unknown_models,
        "maxTokensField": provider.max_tokens_field,
        "deduplicateStreamText": provider.deduplicate_stream_text,
        "bufferStreamText": provider.buffer_stream_text,
        "fidelityMode": provider.fidelity_mode,
        "toolUse": provider.tool_use,
    })
}

fn providers_doctor() -> Result<(), AppError> {
    let config = AppConfig::load()?;
    let issues = config.validation_issues();
    let errors = issues
        .iter()
        .filter(|issue| issue.severity == ConfigIssueSeverity::Error)
        .count();
    let warnings = issues
        .iter()
        .filter(|issue| issue.severity == ConfigIssueSeverity::Warning)
        .count();

    println!("ModelGate provider doctor");
    println!("  default_provider: {}", config.default_provider);
    println!("  provider_count: {}", config.provider_order.len());

    for provider_id in &config.provider_order {
        let Some(provider) = config.providers.get(provider_id) else {
            println!();
            println!("[ERROR] provider `{provider_id}` is listed in provider_order but missing");
            continue;
        };
        let api_key_status = if provider.api_key.is_some() {
            "set"
        } else if provider.api_key_required {
            "missing"
        } else {
            "not required"
        };
        let api_key_env = provider.api_key_env.as_deref().unwrap_or("-");
        let model_count = provider.models.len();
        let model_prefix_count = provider.model_prefixes.len();

        println!();
        println!("provider: {provider_id}");
        println!("  display_name: {}", provider.display_name);
        println!("  protocol: {:?}", provider.protocol);
        println!("  base_url: {}", provider.base_url);
        println!("  api_key_env: {api_key_env}");
        println!("  api_key: {api_key_status}");
        println!("  default_model: {}", provider.default_model);
        println!("  models: {model_count}");
        println!("  model_prefixes: {model_prefix_count}");
        println!(
            "  route_unknown_models: {}",
            if provider.passthrough_unknown_models {
                "passthrough"
            } else {
                "default-model"
            }
        );
        println!("  max_tokens_field: {:?}", provider.max_tokens_field);
        println!(
            "  stream_text_rewrite: deduplicate={}, buffer={}",
            provider.deduplicate_stream_text, provider.buffer_stream_text
        );
        println!(
            "  tool_use: supported={}, tool_choice={}, parallel={}, streaming_arguments={:?}",
            provider.tool_use.supported,
            provider.tool_use.tool_choice,
            provider.tool_use.parallel_tool_calls,
            provider.tool_use.streaming_arguments
        );
    }

    for issue in &issues {
        let label = match issue.severity {
            ConfigIssueSeverity::Error => "ERROR",
            ConfigIssueSeverity::Warning => "WARN",
        };
        println!("[{label}] {}", issue.message);
    }

    if errors > 0 {
        return Err(AppError::Config(format!(
            "provider doctor failed with {errors} error(s) and {warnings} warning(s)"
        )));
    }

    println!();
    println!("ModelGate provider doctor passed: {warnings} warning(s).");
    Ok(())
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct LocalBackupFile {
    schema_version: u32,
    service: String,
    generated_at: String,
    contains_secrets: bool,
    auth_store_path: String,
    control_store_path: String,
    auth: Value,
    control: Value,
}

fn export_backup(path: &str) -> Result<(), AppError> {
    let auth_store = JsonStore::open("auth", AuthStore::default_data_path())?;
    let control_store = JsonStore::open("control", ControlStore::default_data_path())?;
    let backup = LocalBackupFile {
        schema_version: 1,
        service: "model-gate".to_owned(),
        generated_at: now_millis().to_string(),
        contains_secrets: true,
        auth_store_path: auth_store.location(),
        control_store_path: control_store.location(),
        auth: auth_store
            .read_value()?
            .unwrap_or_else(|| json!({ "users": [] })),
        control: control_store
            .read_value()?
            .unwrap_or_else(default_control_json),
    };
    write_json_file(Path::new(path), &serde_json::to_value(backup)?)?;
    println!("ModelGate backup written to {path}");
    Ok(())
}

fn validate_backup(path: &str) -> Result<(), AppError> {
    let backup = load_backup(path)?;
    let user_count = backup
        .auth
        .get("users")
        .and_then(Value::as_array)
        .map(Vec::len)
        .unwrap_or(0);
    let api_key_count = backup
        .control
        .get("apiKeys")
        .and_then(Value::as_array)
        .map(Vec::len)
        .unwrap_or(0);
    println!(
        "ModelGate backup valid: {user_count} user(s), {api_key_count} API key record(s), contains_secrets={}",
        backup.contains_secrets
    );
    Ok(())
}

fn restore_backup(path: &str) -> Result<(), AppError> {
    let backup = load_backup(path)?;
    let auth_store = JsonStore::open("auth", AuthStore::default_data_path())?;
    let control_store = JsonStore::open("control", ControlStore::default_data_path())?;
    backup_existing_state(path, "auth", auth_store.read_value()?)?;
    backup_existing_state(path, "control", control_store.read_value()?)?;
    auth_store.write_value(&backup.auth)?;
    control_store.write_value(&backup.control)?;
    println!(
        "ModelGate backup restored to {} and {}",
        auth_store.location(),
        control_store.location()
    );
    Ok(())
}

fn load_backup(path: &str) -> Result<LocalBackupFile, AppError> {
    let raw = fs::read_to_string(path)?;
    let backup: LocalBackupFile = serde_json::from_str(&raw)?;
    if backup.schema_version != 1 || !matches!(backup.service.as_str(), "model-gate" | "model-port")
    {
        return Err(AppError::InvalidRequest(
            "not a supported ModelGate backup".to_owned(),
        ));
    }
    if !backup.auth.get("users").is_some_and(Value::is_array) {
        return Err(AppError::InvalidRequest(
            "backup auth.users must be an array".to_owned(),
        ));
    }
    if !backup.control.is_object() {
        return Err(AppError::InvalidRequest(
            "backup control must be an object".to_owned(),
        ));
    }
    crate::auth::validate_backup_document(&backup.auth)?;
    crate::control::validate_backup_document(&backup.control)?;
    Ok(backup)
}

fn write_json_file(path: &Path, value: &Value) -> Result<(), AppError> {
    write_json_file_atomic(path, value)
}

fn backup_existing_state(path: &str, label: &str, value: Option<Value>) -> Result<(), AppError> {
    let Some(value) = value else {
        return Ok(());
    };
    let backup_path = format!("{path}.{label}.bak.{}.json", now_millis());
    write_json_file(Path::new(&backup_path), &value)
}

fn default_control_json() -> Value {
    json!({
        "teams": [],
        "apiKeys": [],
        "quotas": [],
        "usage": [],
        "spendLedger": {},
        "routeConfig": {},
        "activities": [],
        "providerTests": [],
        "providerHealth": [],
    })
}

fn now_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| u64::try_from(duration.as_millis()).unwrap_or(u64::MAX))
        .unwrap_or(0)
}

fn print_usage() {
    println!(
        "Usage:\n  model-gate\n  model-gate config validate\n  model-gate config inspect\n  model-gate providers doctor\n  model-gate backup export <path>\n  model-gate backup validate <path>\n  model-gate backup restore <path> --yes\n\nCommands:\n  config validate          Load and validate configuration without starting the server\n  config inspect           Print the effective configuration with secrets redacted\n  providers doctor         Inspect provider configuration without paid upstream calls\n  backup export <path>     Export a complete local backup with hashed auth material\n  backup validate <path>   Validate a local backup file\n  backup restore <path> --yes\n                           Restore local state after backing up current files"
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(values: &[&str]) -> Vec<String> {
        values.iter().map(|value| (*value).to_owned()).collect()
    }

    #[test]
    fn parses_server_and_read_only_commands() {
        assert_eq!(parse_command(&[]).unwrap(), Command::Serve);
        assert_eq!(parse_command(&args(&["--help"])).unwrap(), Command::Help);
        assert_eq!(
            parse_command(&args(&["config", "validate"])).unwrap(),
            Command::ValidateConfig
        );
        assert_eq!(
            parse_command(&args(&["config", "inspect"])).unwrap(),
            Command::InspectConfig
        );
        assert_eq!(
            parse_command(&args(&["providers", "doctor"])).unwrap(),
            Command::ProvidersDoctor
        );
        assert_eq!(
            parse_command(&args(&["backup", "validate", "backup.json"])).unwrap(),
            Command::ValidateBackup("backup.json".to_owned())
        );
    }

    #[test]
    fn restore_requires_explicit_confirmation() {
        assert!(parse_command(&args(&["backup", "restore", "backup.json"])).is_err());
        assert_eq!(
            parse_command(&args(&["backup", "restore", "backup.json", "--yes"])).unwrap(),
            Command::RestoreBackup("backup.json".to_owned())
        );
    }

    #[test]
    fn redacted_effective_config_does_not_include_secrets() {
        let mut providers = std::collections::HashMap::new();
        providers.insert(
            "test".to_owned(),
            ProviderConfig {
                display_name: "Test Provider".to_owned(),
                protocol: crate::config::ProviderProtocol::OpenaiCompat,
                base_url: "https://api.example.test/v1".to_owned(),
                api_key_env: Some("TEST_API_KEY".to_owned()),
                api_key: Some("provider-secret-never-render".to_owned()),
                api_key_required: true,
                default_model: "test-model".to_owned(),
                models: vec!["test-model".to_owned()],
                model_prefixes: vec!["test-".to_owned()],
                passthrough_unknown_models: false,
                max_tokens_field: crate::config::MaxTokensField::MaxCompletionTokens,
                deduplicate_stream_text: false,
                buffer_stream_text: false,
                fidelity_mode: crate::config::FidelityMode::BestEffort,
                tool_use: crate::config::ToolUseConfig::default(),
            },
        );
        let config = AppConfig {
            bind_addr: "127.0.0.1:17878".parse().unwrap(),
            max_request_body_bytes: 1024,
            max_concurrent_requests: 8,
            auth_token: Some("client-secret-never-render".to_owned()),
            default_provider: "test".to_owned(),
            provider_order: vec!["test".to_owned()],
            providers,
            aliases: std::collections::HashMap::new(),
        };

        let output = redacted_effective_config_json(&config).to_string();

        assert!(!output.contains("provider-secret-never-render"));
        assert!(!output.contains("client-secret-never-render"));
        assert!(output.contains(r#""apiKey":"set""#));
        assert!(output.contains(r#""clientToken":"set""#));
    }
}
