window.onload = () => {

    // Utilities and state.
    const appState = new AppState();
    const utils = new Utils(appState);
    const visibility = new Visibility(utils);
    const persistence = new Persistence(appState, utils);

    // Fragments
    const editor = new Editor(appState, visibility, utils);
    const navigation = new Navigation(appState, utils);
    const settings = new Settings(appState, utils, persistence, visibility);
    const finder = new Finder(appState, utils);
    const preview = new Preview(appState, utils, visibility);
    const images = new Images(appState, utils, visibility);
    const search = new Search(appState, utils, visibility);

    APP.appState = appState;
    APP.utils = utils;
    APP.visibility = visibility;
    APP.persistence = persistence;
    APP.editor = editor;
    APP.navigation = navigation;
    APP.settings = settings;
    APP.finder = finder;
    APP.preview = preview;
    APP.images = images;
    APP.search = search;

    const keyboardHandlers = [
        finder,
        editor,
        navigation,
        settings
    ];

    const resizeHandlers = [
        utils,
        finder,
        navigation
    ];

    // Load the app state.
    persistence.rehydrateState();

    // Global keyboard shortcuts.
    window.onkeydown = (e) => {
        for (const fragment of keyboardHandlers) {
            if (fragment.onKeyPressed(e)) {
                e.preventDefault();
                break;
            }
        }
    };

    // Resize handlers.
    const doResize = () => {
        for (const fragment of resizeHandlers) {
            fragment.resize();
        }
    };
    doResize();
    window.onresize = doResize;

    // Misc. event handlers.
    window.onbeforeunload = () => utils.beforeUnload();
};