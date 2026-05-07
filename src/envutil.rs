use std::{env, ffi::OsString};

pub fn var(name: &str) -> Result<String, env::VarError> {
    env::var(name).or_else(|err| legacy_name(name).map(env::var).unwrap_or_else(|| Err(err)))
}

pub fn var_os(name: &str) -> Option<OsString> {
    env::var_os(name).or_else(|| legacy_name(name).and_then(env::var_os))
}

pub fn legacy_name(name: &str) -> Option<String> {
    name.strip_prefix("MODELGATE_")
        .map(|suffix| format!("MODELPORT_{suffix}"))
}

#[cfg(test)]
mod tests {
    use super::legacy_name;

    #[test]
    fn maps_modelgate_prefix_to_modelport_prefix() {
        assert_eq!(
            legacy_name("MODELGATE_AUTH_TOKEN").as_deref(),
            Some("MODELPORT_AUTH_TOKEN")
        );
        assert_eq!(legacy_name("ANTHROPIC_AUTH_TOKEN"), None);
    }
}
