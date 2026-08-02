use std::{env, ffi::OsString};

pub(crate) fn var(name: &str) -> Result<String, env::VarError> {
    env::var(name)
}

pub(crate) fn var_os(name: &str) -> Option<OsString> {
    env::var_os(name)
}
