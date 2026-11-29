// Pas de console noire à côté de la fenêtre sous Windows, dans la version installée.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    taniere_lanceur_lib::run()
}
