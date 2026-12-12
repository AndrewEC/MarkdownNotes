class Navigation {

    #logger = new Logger('Navigation');

    #appState = null;
    #utils = null;
    #isMenuVisible = true;
    #isMobileSized = false;

    constructor(appState, utils) {
        this.#appState = appState;
        this.#utils = utils;

        this.#appState.addPropertyChangedListener(this.#onStatePropertyChanged.bind(this));
        this.#registerButtonClickEvents();
        this.#listenForUrlChanges();
    }

    onKeyPressed(e) {
        if (e.keyCode === Constants.KeyCodes.n && e.ctrlKey) {
            if (!this.#appState.isEditing) {
                this.#createNewPage();
                return true;
            }
        }

        return false;
    }

    resize() {
        if (window.innerWidth > Constants.MobileBreakpoint) {
            this.#isMobileSized = false;
            this.#utils.getElement(Constants.Ids.Fragments.Navigation.mobileContainer)
                .removeAttribute('style');
            this.#isMenuVisible = true;
        } else if (!this.#isMobileSized) {
            this.#isMobileSized = true;
            this.#utils.getElement(Constants.Ids.Fragments.Navigation.mobileContainer)
                .style.display = 'none';
            this.#isMenuVisible = false;
        }
    }

    #registerButtonClickEvents() {
        const thisRef = this;
        this.#utils.registerButtonClicks([
            {
                id: Constants.Ids.Fragments.Navigation.buttonSettings,
                callback: () => thisRef.#utils.updateQuery(Constants.LocationHashes.settings)
            },
            {
                id: Constants.Ids.Fragments.Navigation.buttonNewPage,
                callback: this.#createNewPage.bind(this)
            },
            {
                id: Constants.Ids.Fragments.Navigation.buttonImages,
                callback: () => thisRef.#utils.updateQuery(Constants.LocationHashes.images)
            },
            {
                id: Constants.Ids.Fragments.Navigation.buttonSearch,
                callback: () => thisRef.#appState.isFinding = true
            },
            {
                id: Constants.Ids.Fragments.Navigation.buttonMenu,
                callback: this.#toggleMenuVisibility.bind(this)
            }
        ]);
    }

    #onStatePropertyChanged(propertyName) {
        switch (propertyName) {
            case Constants.StateProperties.title:
            case Constants.StateProperties.currentPage:
            case Constants.StateProperties.hasUnsavedChanges:
                this.#updateTitle();
                break;
            case Constants.StateProperties.state:
                this.#rehydrate();
                break;
            case Constants.StateProperties.pages:
            case Constants.StateProperties.order:
                this.#updateNavList();
                break;
            case Constants.StateProperties.autoSavedChanges:
                this.#updateTitle();
                this.#updateNavList();
                break;
            case Constants.StateProperties.queryParams:
                this.#onPageNavigation();
                break;
        }
    }

    #onPageNavigation() {
        if (!this.#isMobileSized) {
            this.#utils.getElement(Constants.Ids.Fragments.Preview.root)
                .scrollTop = 0;
        } else {
            this.#utils.getElement(Constants.Ids.Fragments.Navigation.mobileContainer)
                .style.display = 'none';
            setTimeout(() => {
                window.scrollTo({ top: 0 });
            }, 0);
        }
    }

    #toggleMenuVisibility() {
        const menuContainer = this.#utils.getElement(Constants.Ids.Fragments.Navigation.mobileContainer);
        const display = menuContainer.style.display;
        const isMenuVisible = display !== 'none';
        if (isMenuVisible) {
            menuContainer.style.display = 'none';
        } else {
            menuContainer.style.display = 'block';
        }
    }

    #createNewPage() {
        let newPageTitle = prompt('New Page Title:');
        if (!newPageTitle) {
            return;
        }

        newPageTitle = newPageTitle.trim();
        if (!newPageTitle) {
            return;
        }

        if (this.#appState.doesPageTitleExist(newPageTitle)) {
            return alert('A page with that title already exists. Page titles must be unique.');
        } else if (Constants.reservedPageTitles.includes(newPageTitle)) {
            return alert('The page title provided is a reserved value and cannot be used.')
        }

        const pageSlug = this.#generatePageSlug();
        this.#logger.log(`Creating new page with title [${newPageTitle}] and slug [${pageSlug}].`);

        const newPage = {
            title: newPageTitle,
            contents: '',
            slug: pageSlug,
            parent: null
        };

        this.#appState.addPage(newPage);
        this.#utils.updateQuery(newPage.title);
    }

    #generatePageSlug() {
        const existingPageSlugs = this.#appState.pages.map(page => page.slug);
        let pageSlug = crypto.randomUUID();
        while (existingPageSlugs.includes(pageSlug)) {
            pageSlug = crypto.randomUUID();
        }
        return pageSlug;
    }

    #rehydrate() {
        this.#updateNavList();
        this.#updateTitle(this.#appState.title);
    }

    #updateNavList() {
        // The nav list is the list of pages that appears on the bottom left-hand side of the page.
        const navContainer = this.#utils.getElement(Constants.Ids.Fragments.Navigation.listContainer);

        const pagesWithoutParents = this.#appState.getPagesInOrder()
            .filter(page => page.parent === null);

        const list = this.#buildNavListUlElement(pagesWithoutParents);

        navContainer.innerHTML = '';
        navContainer.appendChild(list);

        const thisRef = this;
        for (let link of navContainer.getElementsByTagName('a')) {
            link.addEventListener('dragstart', (e) => {
                thisRef.#appState.elementBeingDragged = e.target;
            });

            link.addEventListener('dragend', (e) => {
                thisRef.#appState.elementBeingDragged = null;
            });
        }
    }

    #buildNavListUlElement(pages) {
        const list = document.createElement('ul');

        for (let i = 0; i < pages.length; i++) {
            const page = pages[i];

            const item = document.createElement('li');
            item.appendChild(this.#buildLink(page));

            const children = this.#getImmediateChildren(page);
            if (children.length > 0) {
                item.appendChild(this.#buildNavListUlElement(children));
            }

            list.append(item);
        }

        return list;
    }

    #getImmediateChildren(parent) {
        // Gets the pages that are direct children of the input parent page.
        return this.#appState.getPagesInOrder()
            .filter(page => page.parent === parent.slug);
    }

    #buildLink(page) {
        let prefix = '';
        if (this.#appState.doesPageHaveUnsavedChange(page.slug)) {
            prefix = '* ';
        }

        const link = document.createElement('a');
        link.href = `javascript:void(0);`;
        link.innerText = `${prefix}${page.title}`;
        link.setAttribute(Constants.XDataAttributes.navigationLinkSourceTitle, page.title);
        const thisRef = this;
        link.onclick = () => thisRef.#utils.updateQuery(page.title);
        return link;
    }

    /**
     * Updates the title element that is located near the top left-hand side of
     * the page to the current notebook title registered in the global app state.
     * 
     * The title in this instance is not the title of a particular page but
     * rather the title of the entire notebook.
     */
    #updateTitle() {
        let prefix = '';
        if (this.#appState.hasAnyUnsavedChange()) {
            prefix = '* ';
        }

        const notebookTitle = `${prefix}${this.#appState.title}`;
        
        this.#utils.getElement(Constants.Ids.Fragments.Navigation.title)
            .innerText = notebookTitle;
        
        const pageTitle = this.#appState.currentPage.title;
        document.title = `${notebookTitle} | ${pageTitle}`;
    }

    #listenForUrlChanges() {
        const thisRef = this;
        let lastUrl = null;
        setInterval(() => {
            const nextUrl = window.location.href;
            if (lastUrl === nextUrl) {
                return;
            }
            lastUrl = nextUrl;
            thisRef.#logger.log(`URL changed to: [${nextUrl}].`);

            if (window.location.search) {
                const queryParams = new URLSearchParams(window.location.search);
                const paramMap = new Map();
                for (const [key, value] of queryParams.entries()) {
                    paramMap.set(key, decodeURIComponent(value));
                }
                thisRef.#appState.updateQueryParams(paramMap);
            } else {
                thisRef.#appState.updateQueryParams(new Map());
            }
        }, 100);
    }
}