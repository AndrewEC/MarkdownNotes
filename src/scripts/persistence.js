class Persistence {

    #logger = new Logger('Persistence');

    #appState = null;
    #utils = null;

    #validationFunctions = [];
    #upgradeFunctions = [];

    constructor(appState, utils) {
        this.#appState = appState;
        this.#utils = utils;

        // "value" is a function that takes in a state object
        // and returns a string if a validation error occurred
        // or null if all validations were passed.
        this.#validationFunctions = [
            {
                version: '1',
                value: this.#validateStateV1.bind(this)
            },
            {
                version: '2',
                value: this.#validateStateV2.bind(this)
            }
        ];

        // "value" refers to the function that accepts a state object and
        // return an upgraded state object.
        this.#upgradeFunctions = [
            {
                fromVersion: '1',
                toVersion: '2',
                value: this.#upgradeV1ToV2.bind(this)
            }
        ];
    }

    save() {
        if (this.#appState.autoSavedChanges.length === 0) {
            this.#appState.hasUnsavedChanges = false;
        }

        const stateContainer = this.#utils.getElement(Constants.Ids.stateContainer);
        stateContainer.innerText = JSON.stringify(this.#appState.getSerializableState());

        const documentHtml = document.documentElement.cloneNode(true);

        // Remove the HTML contents of select elements to reduce the size of the final output.
        // These elements are automatically rehydrated upon loading the notebook.
        const cleanElementIds = [
            Constants.Ids.Fragments.Preview.viewContainer,
            Constants.Ids.Fragments.Navigation.listContainer
        ];
        for (const cleanElementId of cleanElementIds) {
            const containerSelector = `#${cleanElementId}`;
            documentHtml.querySelectorAll(containerSelector)[0].innerHTML = '';
        }

        // Prepend the DOCTYPE declaration since it's not part of the outerHTML property.
        const documentString = `<!DOCTYPE html>${documentHtml.outerHTML}`;
        const blob = new Blob([documentString], { type: 'text' });

        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `${this.#appState.title}.html`;
        link.click();
        URL.revokeObjectURL(objectUrl);
    }

    rehydrateState() {
        this.#logger.log('Rehydrating state from state container.');
        let nextState = null;

        try {
            const stateContainer = this.#utils.getElement(Constants.Ids.stateContainer);
            this.#logger.log(stateContainer.innerText);
            nextState = JSON.parse(stateContainer.innerText);

            const validationResult = this.validateState(nextState);
            if (validationResult) {
                alert(`Invalid state data was found. ${validationResult}`);
                nextState = this.#appState.getSerializableState();
            }

            nextState = this.upgradeToCurrentVersion(nextState);

        } catch (error) {
            this.#logger.log('An error occurred while rehydrating state. Continuing with default state.');
            alert('Previous save data could not be loaded. It may be corrupt or incompatible with this version of MarkdownNotes.');
            nextState = this.#appState.getSerializableState();
        }

        this.#updateCustomScriptBlock(nextState);
        this.#utils.getElement(Constants.Ids.rootCustomStyles).innerText = nextState.customStyles;

        this.#appState.hydrate(nextState);
    }

    #updateCustomScriptBlock(nextState) {
        this.#utils.getElement(Constants.Ids.rootCustomScripts).remove();

        const scriptBlock = document.createElement('script');
        scriptBlock.setAttribute('type', 'text/javascript');
        scriptBlock.textContent = nextState.customScripts.replace('\\n', '');
        scriptBlock.id = Constants.Ids.rootCustomScripts;
        document.body.appendChild(scriptBlock);
    }

    upgradeToCurrentVersion(state) {
        state = JSON.parse(JSON.stringify(state));

        try {
            let version = this.#getVersion(state);
            while (version !== Constants.Versions.Save.Current) {
                state = this.#getUpgradeFunction(version).value(state);
                version = this.#getVersion(state);
            }
            return state;
        } catch (error) {
            this.#logger.log(`Failed to upgrade state. Cause: [${error}].`);
        }

        return state;
    }

    #getUpgradeFunction(version) {
        return this.#upgradeFunctions.find(definition => definition.fromVersion === version);
    }

    #getVersion(state) {
        if (!state || !state.version || typeof state.version !== 'string') {
            this.#logger.log('No valid version could be found within state object. Default to current save version.');
            state.version = Constants.Versions.Save.Current;
        }
        return state.version;
    }

    #getValidationFunction(version) {
        return this.#validationFunctions.find(definition => definition.version === version);
    }

    validateState(state) {
        try {
            const version = this.#getVersion(state);
            this.#logger.log(`Validating state. State version is [${version}].`);

            const validationFunction = this.#getValidationFunction(version);
            if (validationFunction) {
                return validationFunction.value(state);
            } else {
                throw new Error(`Data contains an unsupported version of: [${version}]`);
            }
        } catch (error) {
            return `State validation failed. Cause: [${error}].`;
        }
    }

    // ===== ===== ===== Upgrades ===== ===== =====
    #upgradeV1ToV2(state) {
        this.#logger.log('Upgrading state from v1 to v2.');
        const nextState = JSON.parse(JSON.stringify(state));
        
        if (!nextState.customScripts) {
            nextState.customScripts = '';
        }

        if (!nextState.customStyles) {
            nextState.customStyles = '';
        }

        nextState.version = Constants.Versions.Save.v2;
        return nextState;
    }
    // ===== ===== ===== Upgrades ===== ===== =====

    // ===== ===== ===== Validations ===== ===== =====
    #validateStateV1(state) {
        if (!state) {
            return "Data was null or undefined.";
        }

        // Validate pages array.
        if (!this.#isNonEmptyArray(state.pages)) {
            return "Invalid pages value. Pages must be an array with at least one element.";
        }
        for (let i = 0; i < state.pages.length; i++) {
            const page = state.pages[i];
            if (!this.#isNonEmptyString(page.slug)) {
                return `Invalid pages value. Page at index [${i}] has an empty or non-string "slug" property.`;
            } else if (!this.#isNonEmptyString(page.title)) {
                return `Invalid pages value. Page at index [${i}] has an empty or non-string "title" property.`;
            } else if (!this.#isString(page.contents)) {
                return `Invalid pages value. Page at index [${i}] has a non-string "contents" property.`;
            } else if (this.#isReservedPageTitle(page.title)) {
                return `Invalid pages value. Page at index [${i}] has a "title" of [${page.title}] that is reserved and can't be used.`;
            }
        }
        if (!this.#areAllUnique(state.pages.map(page => page.title))) {
            return 'Invalid pages value. All pages must have a unique title.';
        } else if (!this.#areAllUnique(state.pages.map(page => page.slug))) {
            return 'Invalid pages value. All pages must have a unique slug.';
        }
        
        // Validate images array.
        if (!this.#isArray(state.images)) {
            return "Invalid images value. Images must be an array.";
        }
        for (let i = 0; i < state.images.length; i++) {
            const image = state.images[i];
            if (!this.#isNonEmptyString(image.name)) {
                return `Invalid image value. Image at index [${i}] has an empty or non-string name property.`;
            } else if (!this.#isNonEmptyString(image.data)) {
                return `Invalid image value. Image at index [${i}] has an empty or non-string data property.`;
            }
        }
        if (!this.#areAllUnique(state.images.map(image => image.name))) {
            return 'Invalid images. All images must have a unique name.';
        }
        
        // Validate order array.
        if (!this.#isNonEmptyArray(state.order)) {
            return "Invalid order value. Order must be an array with at least one element.";
        }
        for (let i = 0; i < state.order.length; i++) {
            const slug = state.order[i];
            if (!this.#isNonEmptyString(slug)) {
                return `Invalid order value. Order at index [${i}] must be a non-empty string.`;
            }

            const matchingPage = state.pages.find(page => page.slug === slug);
            if (!matchingPage) {
                return `Invalid order value. Order at index [${i}] does match the slug of any known page.`;
            }
        }
    }

    #validateStateV2(state) {
        const v1Validation = this.#validateStateV1(state);
        if (v1Validation) {
            return v1Validation;
        }

        if (!this.#isString(state.customStyles)) {
            return 'Invalid customStyles. customStyles must be a string.';
        } else if (!this.#isString(state.customScripts)) {
            return 'Invalid customScripts. customScripts must be a string.';
        }
    }

    #isReservedPageTitle(pageTitle) {
        return Constants.reservedPageTitles.includes(pageTitle);
    }

    #areAllUnique(values) {
        return [...new Set(values)].length === values.length;
    }

    #isString(value) {
        return typeof value === 'string';
    }

    #isNonEmptyString(value) {
        return this.#isString(value) && value.trim() !== '';
    }
    
    #isArray(value) {
        return value && Array.isArray(value);
    }

    #isNonEmptyArray(value) {
        return this.#isArray(value) && value.length > 0;
    }
    // ===== ===== ===== Validations ===== ===== =====
}