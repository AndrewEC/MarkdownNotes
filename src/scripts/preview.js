class Preview {

    #logger = new Logger('Preview');

    #appState = null;
    #utils = null;
    #visibility = null;

    constructor(appState, utils, visibility) {
        this.#appState = appState;
        this.#utils = utils;
        this.#visibility = visibility;

        this.#appState.addPropertyChangedListener(this.#onAppStateChanged.bind(this));
        this.#registerButtonClickEvents();
    }

    #registerButtonClickEvents() {
        this.#utils.registerButtonClicks([
            {
                id: Constants.Ids.Fragments.Preview.buttonDelete,
                callback: this.#deletePage.bind(this)
            }
        ]);
    }

    #onAppStateChanged(propertyName) {
        switch (propertyName) {
            case Constants.StateProperties.state:
            case Constants.StateProperties.currentPage:
                this.#previewPage();
                break;
            case Constants.StateProperties.queryParams:
                this.#navigateToPage();
                break;
        }
    }

    #navigateToPage() {
        const pageTitle = this.#appState.queryParams.get('page');
        if (Constants.reservedPageTitles.includes(pageTitle)) {
            return;
        }

        this.#logger.log(`Navigating to page with title: [${pageTitle}].`);

        const nextPage = this.#appState.pages.find(page => page.title === pageTitle);
        if (!nextPage) {
            const firstPageTitle = this.#appState.getFirstPage().title;
            this.#logger.log(`Page with title [${pageTitle}] could not be found. Defaulting to first page of [${firstPageTitle}].`);
            this.#utils.updateQuery(firstPageTitle);
            return;
        }

        this.#appState.currentPage = nextPage;
    }

    #previewPage() {
        const page = this.#appState.currentPage;

        if (!page || !page.title || Constants.reservedPageTitles.includes(page.title)) {
            return;
        }

        this.#logger.log(`Previewing page titled [${page.title}].`);

        this.#visibility.showPreview();

        const viewContainer = this.#utils.getElement(Constants.Ids.Fragments.Preview.viewContainer);

        let markdown = page.contents;
        markdown = this.#tryInsertTableOfContents(page, markdown);
        viewContainer.innerHTML = marked.parse(markdown);

        this.#addEmbededImages(viewContainer);
        this.#addPageLinks(viewContainer);
    }

    #tryInsertTableOfContents(page, markdown) {
        const updatedLines = [];

        const lines = markdown.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line === '[TOC](page/sub)') {
                updatedLines.push(this.#getSubPageTableOfContentsMarkdown(page));
            } else if (line === '[TOC](page/all)') {
                updatedLines.push(this.#getEntireTableOfContentsMarkdown());
            } else {
                updatedLines.push(line);
            }
        }

        return updatedLines.join('\n');
    }

    #getEntireTableOfContentsMarkdown() {
        const lines = [];
        
        for (let page of this.#appState.getPagesInOrder().filter(page => !page.parent)) {
            lines.push(this.#getTableEntryContents(page, 0));
        }

        return lines.join('');
    }

    #getSubPageTableOfContentsMarkdown(page) {
        const childPages = this.#appState.getPagesInOrder().filter(childPage => childPage.parent === page.slug);
        return childPages
            .map(childPage => this.#getTableEntryContents(childPage, 0))
            .join('');
    }

    #getTableEntryContents(page, indentation) {
        // [Link Text](page/Page_Title_Here)
        let contents = ' '.repeat(indentation)
            + '* '
            + `[${page.title}](page/${page.title.replaceAll(' ', '_')})`;

        return contents
            + '\n'
            + this.#appState.getPagesInOrder().filter(childPage => childPage.parent === page.slug)
            .map(childPage => this.#getTableEntryContents(childPage, indentation + 4))
            .join('');
    }

    /**
     * Find all img tags within the HTML of the container, check if the source
     * (src) of the image starts with image/, then attempt to replace the src
     * with the base64 encoded data of the actual image.
     * 
     * @param {HTMLElement} viewContainer The html element containing the link elements
     *  to be updated.
     */
    #addEmbededImages(viewContainer) {

        const images = viewContainer.getElementsByTagName('img');
        if (images.length === 0) {
            return;
        }

        for (let i = 0; i < images.length; i++) {
            const imageElement = images[i];
            const src = imageElement.getAttribute('src');
            if (!src || !src.startsWith(Constants.Prefixes.embeddedImageSrc)) {
                continue;
            }

            const desiredImageName = src.replace(Constants.Prefixes.embeddedImageSrc, '');
            const image = this.#appState.images.find(image => image.name === desiredImageName);
            if (!image) {
                imageElement.setAttribute('alt', `[Image Error: image with name not found: ${desiredImageName}]`);
                imageElement.classList.add(Constants.lookupErrorClass);
                continue;
            } else {
                imageElement.setAttribute('src', image.data);
                imageElement.setAttribute('style', 'max-width: 100%;');
            }
        }
    }

    /**
     * Find all links within the HTML of the container, check if the href of the link
     * starts with "page/"" then attempt to update the link to call a javascript
     * function to navigate the user to the desired page.
     * 
     * @param {HTMLElement} viewContainer The html element containing the link elements
     *  to be updated.
     */
    #addPageLinks(viewContainer) {
        const links = viewContainer.getElementsByTagName('a');
        if (links.length === 0) {
            return;
        }

        for (let i = 0; i < links.length; i++) {
            const linkElement = links[i];
            const href = linkElement.getAttribute('href');
            if (!href || !href.startsWith(Constants.Prefixes.pageLink)) {
                continue;
            }

            const desiredPageTitle = href.replace(Constants.Prefixes.pageLink, '')
                .replaceAll('_', ' ');
            const page = this.#appState.pages.find(page => page.title === desiredPageTitle);
            if (page) {
                linkElement.setAttribute('href', 'javascript:void(0);');
                const thisRef = this;
                linkElement.onclick = () => {
                    thisRef.#utils.updateQuery(page.title);
                };
            } else {
                linkElement.removeAttribute('href');
                linkElement.innerText = `[Link Error: Page with title not found: ${desiredPageTitle}]`;
                linkElement.classList.add(Constants.lookupErrorClass);
            }
        }
    }

    #deletePage() {
        const pageToDelete = this.#appState.currentPage;
        this.#logger.log(`Deleting page with title: [${pageToDelete.title}].`);

        let pages = this.#appState.pages;

        if (pages.length === 1) {
            return alert('Page cannot be deleted because it is the last page left.');
        }

        if (!confirm('Are you sure you want to delete this page? This action cannot be undone.')) {
            return;
        }

        pages = pages.filter(page => page.slug !== pageToDelete.slug);

        // If the page being deleted was a parent of another page then shift all those
        // pages up one spot in the hierarchy.
        for (let i = 0; i < pages.length; i++) {
            const otherPage = pages[i];
            if (otherPage.parent === pageToDelete.slug) {
                otherPage.parent = pageToDelete.parent;
            }
        }

        this.#appState.pages = pages;
        
        this.#utils.updateQuery(this.#appState.getFirstPage().title);
    }
}