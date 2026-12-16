// Application bureau : fenêtre native, dialogues système (ouvrir, enregistrer) et accès aux fichiers
// choisis par l'utilisateur. Seul accès réseau : la session de collaboration (module collab), ouverte
// à la demande et limitée au réseau local.
mod approved;
mod atomic;
mod collab;
mod discovery;
mod dwg;
mod pdfsec;
mod secure;

/// Délai au bout duquel la fenêtre principale est affichée d'office si l'interface ne l'a pas fait
const STARTUP_SHOW_DELAY_SECS: u64 = 8;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        // Dossier d'enregistrement choisi dans les Paramètres : l'autorisation d'y écrire survit au redémarrage
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_opener::init())
        .manage(collab::CollabServer::default())
        .manage(dwg::DwgConverter::default())
        .setup(|app| {
            // Filet de sécurité : la fenêtre part cachée et c'est l'interface qui l'affiche une fois sa
            // disposition restaurée. Si l'interface plante au chargement, la fenêtre est affichée quand même :
            // l'application ne doit jamais tourner sans fenêtre.
            use tauri::Manager;
            if let Some(window) = app.get_webview_window("main") {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(STARTUP_SHOW_DELAY_SECS));
                    if !window.is_visible().unwrap_or(false) {
                        let _ = window.show();
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            collab::collab_host_start,
            collab::collab_host_stop,
            collab::collab_host_status,
            collab::collab_kick,
            collab::collab_local_addresses,
            discovery::collab_discover,
            dwg::dwg_to_dxf,
            dwg::dwg_cancel,
            pdfsec::pdf_protect,
            atomic::save_text_atomic,
            approved::program_choose,
            approved::program_is_approved
        ])
        .build(tauri::generate_context!())
        .expect("erreur au lancement d'AV Diagram")
        .run(|app, event| {
            // Rien de ce que l'application a lancé ne lui survit
            if let tauri::RunEvent::Exit = event {
                use tauri::Manager;
                app.state::<dwg::DwgConverter>().stop();
                // Fermeture de l'application : session interrompue, pas terminée (un poste de secours peut
                // prendre le relais, la session reprend au retour de l'hôte)
                app.state::<collab::CollabServer>().stop(false);
            }
        });
}
