use std::{env, ffi::OsString};

const LEGACY_PREFIX: &str = "MODELPORT_";
const PREFERRED_PREFIX: &str = "MODELGATE_";

pub(crate) fn preferred_name(name: &str) -> Option<String> {
    name.strip_prefix(LEGACY_PREFIX)
        .map(|suffix| format!("{PREFERRED_PREFIX}{suffix}"))
}

pub(crate) fn display_name(name: &str) -> String {
    preferred_name(name).unwrap_or_else(|| name.to_owned())
}

pub(crate) fn var(name: &str) -> Result<String, env::VarError> {
    if let Some(preferred) = preferred_name(name) {
        match env::var(preferred) {
            Ok(value) => return Ok(value),
            Err(env::VarError::NotPresent) => {}
            Err(error) => return Err(error),
        }
    }
    env::var(name)
}

pub(crate) fn var_os(name: &str) -> Option<OsString> {
    preferred_name(name)
        .and_then(env::var_os)
        .or_else(|| env::var_os(name))
}

#[cfg(test)]
mod tests {
    use std::sync::Mutex;

    use super::*;

    static ENV_LOCK: Mutex<()> = Mutex::new(());

    #[test]
    fn maps_legacy_service_names_to_modelgate() {
        assert_eq!(
            preferred_name("MODELPORT_HTTP_REQUEST_TIMEOUT_SECS").as_deref(),
            Some("MODELGATE_HTTP_REQUEST_TIMEOUT_SECS")
        );
    }

    #[test]
    fn leaves_provider_and_client_names_unchanged() {
        assert!(preferred_name("ANTHROPIC_AUTH_TOKEN").is_none());
        assert!(preferred_name("DEEPSEEK_API_KEY").is_none());
    }

    #[test]
    fn prefers_modelgate_and_falls_back_to_modelport() {
        let _guard = ENV_LOCK.lock().expect("env lock poisoned");
        unsafe {
            env::set_var("MODELPORT_TEST_ENV_COMPAT", "legacy");
            env::set_var("MODELGATE_TEST_ENV_COMPAT", "preferred");
        }

        assert_eq!(var("MODELPORT_TEST_ENV_COMPAT").as_deref(), Ok("preferred"));

        unsafe { env::remove_var("MODELGATE_TEST_ENV_COMPAT") };
        assert_eq!(var("MODELPORT_TEST_ENV_COMPAT").as_deref(), Ok("legacy"));

        unsafe { env::remove_var("MODELPORT_TEST_ENV_COMPAT") };
    }
}
