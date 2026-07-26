class Preview {

    #logger = new Logger('Preview');

    #HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    #CURRENT_PAGE_TOC_PLACEHOLDER_CLASS = '__current_page_toc__';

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

        let nextPage;
        if (pageTitle) {
            nextPage = this.#appState.pages.find(page => page.title === pageTitle);
        }

        if (!nextPage) {
            nextPage = this.#appState.getFirstPage();
            this.#logger.log(`Page with title [${pageTitle}] could not be found. Defaulting to first page of [${nextPage.title}].`);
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

        this.#addIdsToHeadings(viewContainer);
        this.#replaceCurrentPageTableOfContents(viewContainer);

        this.#addEmbededImages(viewContainer);
        this.#addPageLinks(viewContainer);

        this.#scrollToDesiredElement();
    }

    #scrollToDesiredElement() {
        if (!window.location.hash) {
            return;
        }

        const elementId = window.location.hash.substring(1);
        this.#logger.log(`Scrolling to element: ${elementId}`);
        const targetElement = document.getElementById(elementId);
        if (targetElement) {
            targetElement.scrollIntoView();
        }
    }

    #addIdsToHeadings(viewContainer) {
        for (let tag of this.#HEADING_TAGS) {
            const headings = viewContainer.getElementsByTagName(tag);
            if (!headings) {
                continue;
            }

            for (let heading of headings) {
                heading.id = encodeURIComponent(heading.innerText.replaceAll(' ', '_'));
            }
        }
    }

    /**
     * There are 3 different types of Table of Contents (TOC) that can be added.
     * 
     * page/current denotes a TOC where the entries in said TOC are anchor links that
     * point to headings on the current page.
     * 
     * page/sub denots a TOC where the links point to all pages that are children
     * (direct or nested) of the current page.
     * 
     * page/all denotes a TOC where the links point to all pages in the notebook
     * including the current page.
     * 
     * @param {*} page The current page being previewed.
     * @param {*} markdown The current markdown contents of the page.
     * @returns The updated markdown containing the contents required the various
     * TOCs.
     */
    #tryInsertTableOfContents(page, markdown) {
        const updatedLines = [];

        const lines = markdown.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line === '[TOC](page/current)') {
                // The real logic for forming the TOC is completed in
                // the replaceCurrentPageTableOfContents method.
                updatedLines.push(`<a class="${this.#CURRENT_PAGE_TOC_PLACEHOLDER_CLASS}"></a>`);
            } else if (line === '[TOC](page/sub)') {
                updatedLines.push(this.#getSubPageTableOfContentsMarkdown(page));
            } else if (line === '[TOC](page/all)') {
                updatedLines.push(this.#getEntireTableOfContentsMarkdown());
            } else {
                updatedLines.push(line);
            }
        }

        return updatedLines.join('\n');
    }

    /**
     * Looks for a link on the page with a class name equal to #CURRENT_PAGE_TOC_PLACEHOLDER_CLASS
     * and replaces the link with a <ul> that contains the links that make up
     * the table of contents.
     * 
     * @param {*} viewContainer 
     * @returns 
     */
    #replaceCurrentPageTableOfContents(viewContainer) {
        const headingElements = viewContainer.getElementsByClassName(this.#CURRENT_PAGE_TOC_PLACEHOLDER_CLASS);
        if (headingElements.length === 0) {
            return;
        }

        const headings = viewContainer.querySelectorAll(this.#HEADING_TAGS.join(','));
        const table = document.createElement('ul');
        for (let heading of headings) {
            const entry = document.createElement('li');

            const link = document.createElement('a');
            link.innerText = heading.innerText;
            link.href = `#${heading.id}`;

            entry.appendChild(link);

            table.appendChild(entry);
        }

        for (let headingElement of headingElements) {
            headingElement.replaceWith(table);
        }
    }

    #getEntireTableOfContentsMarkdown() {
        const lines = [];
        
        for (let page of this.#appState.getPagesInOrder().filter(page => !page.parent)) {
            lines.push(this.#getTableEntryContents(page, 0));
        }

        return lines.join('');
    }

    #getSubPageTableOfContentsMarkdown(page) {
        return this.#appState.getPagesInOrder()
            .filter(childPage => childPage.parent === page.slug)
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

            let desiredPageTitle = href.replace(Constants.Prefixes.pageLink, '');
            let hash = null;
            
            if (desiredPageTitle.includes('#')) {
                const index = desiredPageTitle.lastIndexOf('#');
                hash = desiredPageTitle.substring(index + 1);
                desiredPageTitle = desiredPageTitle.substring(0, index);
            }
            desiredPageTitle = desiredPageTitle.replaceAll('_', ' ');

            const page = this.#appState.pages.find(page => page.title === desiredPageTitle);
            if (page) {
                linkElement.setAttribute('href', 'javascript:void(0);');
                const thisRef = this;
                linkElement.onclick = () => {
                    thisRef.#utils.updateQuery(page.title, null, hash);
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