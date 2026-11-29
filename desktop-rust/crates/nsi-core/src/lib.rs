//! Cœur de l'application de bureau « La tanière du code ».
//!
//! - [`sandbox`] : CPython 3.12 WebAssembly dans wasmtime, sans fichiers, réseau ni variables d'environnement ;
//! - [`seal`] : ouverture des jeux de tests chiffrés pour cette seule instance de l'application ;
//! - [`api`] : connexion à Supabase et aux routes `/api/desktop` du site, sans aucune clé embarquée.

pub mod api;
pub mod messages;
pub mod sandbox;
pub mod seal;
