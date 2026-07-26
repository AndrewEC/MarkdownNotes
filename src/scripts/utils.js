const MOBILE_VIEW_MAX_WIDTH = 800;

class Utils {

    #state = null;

    constructor(state) {
        this.#state = state;
    }

    getElement(id) {
        const element = document.getElementById(id);
        if (!element) {
            throw new Error(`Could not find element on page with ID of: [${id}]`);
        }
        return element;
    }

    registerButtonClicks(definitions) {
        for (let i = 0; i < definitions.length; i++) {
            const definition = definitions[i];
            this.getElement(definition.id).onclick = () => definition.callback();
        }
    }

    resize() {
        let height = `${window.innerHeight - 10}px`;

        if (window.innerWidth < MOBILE_VIEW_MAX_WIDTH) {
            height = '100%';
        }

        this.#getElementsAndApply([
            Constants.Ids.Fragments.Navigation.root,
            Constants.Ids.Fragments.Preview.root,
            Constants.Ids.Fragments.Editor.root,
            Constants.Ids.Fragments.Settings.root,
            Constants.Ids.Fragments.Images.root,
            Constants.Ids.Fragments.Search.root
        ], (element) => element.style.height = height);
    }

    beforeUnload() {
        if (this.#state.hasAnyUnsavedChange()) {
            return 'You have unsaved changes. Are you sure you want to leave?';
        }
    }

    updateQuery(pageTitle, additionalProperties, hash) {
        let queryString = null;
        if (!additionalProperties) {
            queryString = `?page=${encodeURIComponent(pageTitle)}`;
        } else {
            let nextString = `?page=${encodeURIComponent(pageTitle)}`;
            for (const key in additionalProperties) {
                nextString += `&${key}=${encodeURIComponent(additionalProperties[key])}`;
            }
            queryString = nextString;
        }

        if (hash) {
            history.pushState(null, '', `${queryString}#${encodeURIComponent(hash)}`);
        } else {
            history.pushState(null, '', queryString);
        }
    }

    #getElementsAndApply(ids, consumer) {
        ids.map(id => this.getElement(id)).forEach(element => consumer(element));
    }
}