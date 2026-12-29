const Constants = {
    Ids: {
        rootContainer: 'root-container',
        rootCustomScripts: 'root-custom-scripts',
        rootCustomStyles: 'root-custom-styles',
        Fragments: {
            Preview: {
                root: 'fragment-preview',
                viewContainer: 'fragment-preview-view-container',
                buttonEdit: 'fragment-preview-button-edit',
                buttonDelete: 'fragment-preview-button-delete'
            },
            Editor: {
                root: 'fragment-editor',
                inputTitle: 'fragment-editor-input-title',
                area: 'fragment-editor-area',
                buttonUpdate: 'fragment-editor-button-update',
                buttonCancel: 'fragment-editor-button-cancel',
                selectParent: 'fragment-editor-select-parent'
            },
            Settings: {
                root: 'fragment-settings',
                buttonSaveOrder: 'fragment-settings-button-save-order',
                buttonResetOrder: 'fragment-settings-button-reset-order',
                buttonUpdateTitle: 'fragment-settings-button-title-update',
                currentTitle: 'fragment-settings-current-title',
                orderTable: 'fragment-settings-table-order',
                dataArea: 'fragment-settings-data-area',
                buttonDataImport: 'fragment-settings-button-data-import',
                appVersionNumberText: 'fragment-settings-app-version-number',
                saveVersionNumberText: 'fragment-settings-save-version-number',
                buttonCopyData: 'fragment-settings-button-data-copy',
                buttonRevealData: 'fragment-settings-button-reveal-data',
                templateOrderTableRow: 'fragment-settings-template-order-row',
                textAreaStyles: 'fragment-settings-styles-area',
                textAreaScripts: 'fragment-settings-scripts-area',
                buttonSaveScripts: 'fragment-settings-button-save-scripts',
                buttonSaveStyles: 'fragment-settings-button-save-styles',
                buttonShowScripts: 'fragment-settings-button-reveal-custom-scripts',
                buttonShowStyles: 'fragment-settings-button-reveal-custom-styles'
            },
            Navigation: {
                root: 'fragment-navigation',
                listContainer: 'fragment-navigation-page-list-container',
                title: 'fragment-navigation-title',
                buttonSave: 'fragment-navigation-button-save',
                buttonNewPage: 'fragment-navigation-button-new-page',
                buttonSettings: 'fragment-navigation-button-settings',
                buttonImages: 'fragment-navigation-button-images',
                buttonSearch: 'fragment-navigation-button-search',
                mobileContainer: 'fragment-navigation-mobile-container',
                buttonMenu: 'fragment-navigation-button-menu',
            },
            Images: {
                root: 'fragment-images',
                buttonEmbed: 'fragment-images-button-embed',
                imageInput: 'fragment-images-image-input',
                imageName: 'fragment-images-input-name',
                imageTable: 'fragment-images-display-table',
                templateTableRow: 'fragment-images-template-table-row'
            },
            Search: {
                root: 'fragment-search',
                resultsContainer: 'fragment-search-results-container'
            },
            Finder: {
                root: 'fragment-finder',
                inputTitle: 'fragment-finder-input-title',
                resultContainer: 'fragment-finder-result-container',
                formInput: 'fragment-finder-form-input'
            }
        },
        stateContainer: 'root-state-container'
    },
    LocationHashes: {
        settings: '__settings__',
        images: '__images__',
        search: '__search__'
    },
    reservedPageTitles: [
        '__settings__',
        '__images__',
        '__search__',
        'none'
    ],
    StateProperties: {
        state: '__state__',
        title: 'title',
        currentPage: 'currentPage',
        pages: 'pages',
        order: 'order',
        images: 'images',
        autoSavedChanges: 'autoSavedChanges',
        hasUnsavedChanges: 'hasUnsavedChanges',
        isEditing: 'isEditing',
        isFinding: 'isFinding',
        queryParams: 'queryParams'
    },
    noParentOption: 'none',
    lookupErrorClass: 'fragment-preview-lookup-error',
    VisibilityOptions: {
        revealEditor: 'revealEditor',
        revealPreview: 'revealPreview',
        revealSettings: 'revealSettings',
        revealImages: 'revealImages',
        revealSearch: 'revealSearch'
    },
    Display: {
        none: 'none',
        block: 'block'
    },
    Prefixes: {
        embeddedImageSrc: 'image/',
        pageLink: 'page/',
        tableOfContents: 'toc'
    },
    KeyCodes: {
        e: 69,
        g: 71,
        n: 78,
        q: 81,
        s: 83,
        comma: 188,
        escape: 27,
        period: 190,
        tab: 9
    },
    MobileBreakpoint: 800,
    XDataAttributes: {
        navigationLinkSourceTitle: 'X-Data-navigationLinkSourceTitle'
    },
    Versions: {
        Save: {
            Current: '2',
            v1: '1',
            v2: '2'
        },
        App: '0.3.0'
    }
};