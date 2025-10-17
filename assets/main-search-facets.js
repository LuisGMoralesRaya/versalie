class FacetFiltersForm extends HTMLElement {
  constructor() {
    super();
    this.onActiveFilterClick = this.onActiveFilterClick.bind(this);
    this.debouncedOnSubmit = debounce((event) => {
      this.onSubmitHandler(event);
    }, 800);

    this.initializeForm();
    this.initContentTypeFilters();
  }

  initializeForm() {
    const facetForm = this.querySelector('form');
    if (facetForm) {
      facetForm.addEventListener('input', this.debouncedOnSubmit.bind(this));
    }
  }

  // Initialize content type filters (All/Products/Articles)
  initContentTypeFilters() {
    const contentTypeFilters = this.querySelectorAll('[data-filter-type="content-type"]');
    contentTypeFilters.forEach(filter => {
      filter.addEventListener('click', this.handleContentTypeClick.bind(this), true);
    });
  }

  // Handle content type changes with clean URL navigation
  handleContentTypeClick(event) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    
    const label = event.currentTarget;
    const input = label.querySelector('input[type="radio"]');
    
    if (input && !input.checked) {
      this.navigateToCleanContentType(input.value);
    }
  }

  // Navigate to clean URL when changing content type (removes other filters)
  navigateToCleanContentType(newType) {
    const currentUrl = new URL(window.location);
    const params = new URLSearchParams();
    
    if (currentUrl.searchParams.get('q')) {
      params.set('q', currentUrl.searchParams.get('q'));
    }
    
    params.set('options[prefix]', 'last');
    
    const sortBy = currentUrl.searchParams.get('sort_by') || 'relevance';
    params.set('sort_by', sortBy);
    
    if (newType) {
      params.set('type', newType);
    }
    
    window.location.href = `${currentUrl.pathname}?${params.toString()}`;
  }

  getSelectedContentType() {
    const contentTypeFilters = document.querySelectorAll('[data-filter-type="content-type"] input:checked');
    return contentTypeFilters.length > 0 ? contentTypeFilters[0].value : '';
  }

  // Create URL parameters from form data
  createSearchParams(form) {
    const formData = new FormData(form);
    const searchParams = [];
    
    for (const [key, value] of formData.entries()) {
      searchParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
    
    // Add content type if selected and not already in form
    const contentTypeFilters = document.querySelectorAll('[data-filter-type="content-type"] input:checked');
    if (contentTypeFilters.length > 0) {
      const selectedType = contentTypeFilters[0].value;
      if (selectedType && !Array.from(formData.keys()).includes('type')) {
        searchParams.push(`type=${encodeURIComponent(selectedType)}`);
      }
    }
    
    return searchParams.join('&');
  }

  // Main form submission handler
  onSubmitHandler(event) {
    event.preventDefault();
    
    // Check if content type changed
    const currentType = new URLSearchParams(window.location.search).get('type') || '';
    const selectedType = this.getSelectedContentType();
    
    if (currentType !== selectedType) {
      this.navigateToCleanContentType(selectedType);
      return;
    }
    
    const targetForm = event.target.closest('form');
    
    if (targetForm?.id === 'FacetSortForm') {
      this.handleSortingSubmit(targetForm, event);
    } else {
      this.handleFilterSubmit(event);
    }
  }

  // Handle desktop sorting form submission
  handleSortingSubmit(sortForm, event) {
    const sortParams = this.createSearchParams(sortForm);
    const mainForm = document.getElementById('FacetFiltersForm');
    const filterParams = mainForm ? this.createSearchParams(mainForm) : '';
    
    const combinedParams = this.combineParams(filterParams, sortParams);
    this.onSubmitForm(combinedParams, event);
  }

  // Handle filter form submission
  handleFilterSubmit(event) {
    const mainForm = document.getElementById('FacetFiltersForm');
    if (mainForm) {
      const searchParams = this.createSearchParams(mainForm);
      this.onSubmitForm(searchParams, event);
    }
  }

  // Combine filter and sort parameters
  combineParams(filterParams, sortParams) {
    const combinedParams = [];
    const sortParamsObj = new URLSearchParams(sortParams);
    const filterParamsObj = new URLSearchParams(filterParams);
    
    for (const [key, value] of filterParamsObj.entries()) {
      combinedParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
    
    for (const [key, value] of sortParamsObj.entries()) {
      if (key === 'sort_by') {
        const filteredParams = combinedParams.filter(param => !param.startsWith('sort_by='));
        combinedParams.length = 0;
        combinedParams.push(...filteredParams);
        combinedParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      } else if (!filterParamsObj.has(key)) {
        combinedParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      }
    }
    
    return combinedParams.join('&');
  }

  onSubmitForm(searchParams, event) {
    FacetFiltersForm.renderPage(searchParams, event);
  }

  // Handle active filter pill removal
  onActiveFilterClick(event) {
    event.preventDefault();
    FacetFiltersForm.toggleActiveFacets();
    const url = event.currentTarget.href.indexOf('?') === -1 
      ? '' 
      : event.currentTarget.href.slice(event.currentTarget.href.indexOf('?') + 1);
    FacetFiltersForm.renderPage(url);
  }

  // Browser history navigation support
  static setListeners() {
    const onHistoryChange = (event) => {
      const searchParams = event.state ? event.state.searchParams : FacetFiltersForm.searchParamsInitial;
      if (searchParams === FacetFiltersForm.searchParamsPrev) return;
      FacetFiltersForm.renderPage(searchParams, null, false);
    };
    window.addEventListener('popstate', onHistoryChange);
  }

  static toggleActiveFacets(disable = true) {
    document.querySelectorAll('.js-facet-remove, facet-remove').forEach((element) => {
      element.classList.toggle('disabled', disable);
    });
  }

  // Main AJAX page rendering function
  static renderPage(searchParams, event, updateURLHash = true) {
    FacetFiltersForm.searchParamsPrev = searchParams;
    const sections = FacetFiltersForm.getSections();
    
    FacetFiltersForm.showLoadingState();
    
    sections.forEach((section) => {
      const url = `${window.location.pathname}?section_id=${section.section}&${searchParams}`;
      const filterDataUrl = (element) => element.url === url;

      FacetFiltersForm.filterData.some(filterDataUrl)
        ? FacetFiltersForm.renderSectionFromCache(filterDataUrl, event)
        : FacetFiltersForm.renderSectionFromFetch(url, event);
    });

    if (updateURLHash) FacetFiltersForm.updateURLHash(searchParams);
  }

  // Show loading indicators
  static showLoadingState() {
    const loadingSpinners = document.querySelectorAll('.loading__spinner');
    loadingSpinners.forEach((spinner) => spinner.classList.remove('hidden'));
    
    const productGridContainer = document.getElementById('ProductGridContainer');
    const countContainer = document.getElementById('ProductCount');
    
    const collectionElement = productGridContainer?.querySelector('.collection');
    if (collectionElement) collectionElement.classList.add('loading');
    if (countContainer) countContainer.classList.add('loading');
  }

  // Fetch new search results via AJAX
  static renderSectionFromFetch(url, event) {
    fetch(url)
      .then((response) => response.text())
      .then((responseText) => {
        FacetFiltersForm.filterData = [...FacetFiltersForm.filterData, { html: responseText, url }];
        FacetFiltersForm.renderAllSections(responseText, event);
      })
      .catch((error) => {
        console.error('Error fetching search results:', error);
        FacetFiltersForm.hideLoadingState();
      });
  }

  // Use cached results for better performance
  static renderSectionFromCache(filterDataUrl, event) {
    const html = FacetFiltersForm.filterData.find(filterDataUrl).html;
    FacetFiltersForm.renderAllSections(html, event);
  }

  // Update all page sections after AJAX response
  static renderAllSections(html, event) {
    FacetFiltersForm.renderFilters(html, event);
    FacetFiltersForm.renderProductGridContainer(html);
    FacetFiltersForm.renderProductCount(html);
    FacetFiltersForm.renderActivePills(html);
  }

  // Update product grid with new results
  static renderProductGridContainer(html) {
    const productGridContainer = document.getElementById('ProductGridContainer');
    if (!productGridContainer) return;
    
    const parsedHTML = new DOMParser().parseFromString(html, 'text/html');
    const newProductGridContainer = parsedHTML.getElementById('ProductGridContainer');
    
    if (newProductGridContainer) {
      productGridContainer.innerHTML = newProductGridContainer.innerHTML;
    }
  }

  // Update results count display
  static renderProductCount(html) {
    const parsedHTML = new DOMParser().parseFromString(html, 'text/html');
    const productCountElement = parsedHTML.getElementById('ProductCount');
    
    if (productCountElement) {
      const container = document.getElementById('ProductCount');
      if (container) {
        container.innerHTML = productCountElement.innerHTML;
        container.classList.remove('loading');
      }
    }
    
    FacetFiltersForm.hideLoadingState();
  }

  // Hide loading indicators
  static hideLoadingState() {
    document.querySelectorAll('.loading__spinner').forEach((spinner) => spinner.classList.add('hidden'));
  }

  // Update active filter pills
  static renderActivePills(html) {
    const parsedHTML = new DOMParser().parseFromString(html, 'text/html');
    const newPillsContainer = parsedHTML.querySelector('.search-results__pills');
    const currentPillsContainer = document.querySelector('.search-results__pills');
    
    if (newPillsContainer && currentPillsContainer) {
      currentPillsContainer.innerHTML = newPillsContainer.innerHTML;
    }
  }

  // Update filter sidebar with new options
  static renderFilters(html, event) {
    const parsedHTML = new DOMParser().parseFromString(html, 'text/html');
    const newFiltersContainer = parsedHTML.querySelector('#FacetFiltersForm');
    const currentFiltersContainer = document.querySelector('#FacetFiltersForm');
    
    if (newFiltersContainer && currentFiltersContainer) {
      const currentAction = currentFiltersContainer.action;
      currentFiltersContainer.innerHTML = newFiltersContainer.innerHTML;
      
      if (currentAction) currentFiltersContainer.action = currentAction;
      
      // Re-initialize after AJAX update
      setTimeout(() => {
        FacetFiltersForm.reinitializeAfterRender();
      }, 10);
    }

    FacetFiltersForm.renderActiveFacets(parsedHTML);
  }

  // Re-initialize components after AJAX render
  static reinitializeAfterRender() {
    const facetForm = document.querySelector('facet-filters-form');
    if (facetForm?.initContentTypeFilters) {
      facetForm.initContentTypeFilters();
    }
    
    FacetFiltersForm.applyDisabledStyles();
    FacetFiltersForm.maintainContentTypeState();
    initDesktopSorting();
  }

  // Apply visual styles to disabled filters
  static applyDisabledStyles() {
    const allFilterItems = document.querySelectorAll('.search-results__filters-item');
    
    allFilterItems.forEach(item => {
      const isDisabled = item.classList.contains('disabled');
      const isActive = item.classList.contains('active');
      
      if (isDisabled && !isActive) {
        FacetFiltersForm.setDisabledStyles(item);
      } else {
        FacetFiltersForm.resetStyles(item);
      }
    });

    FacetFiltersForm.maintainContentTypeState();
  }

  static setDisabledStyles(item) {
    const checkbox = item.querySelector('.search-results__filters-checkbox');
    const input = item.querySelector('input');
    
    Object.assign(item.style, {
      opacity: '0.5',
      pointerEvents: 'none',
      cursor: 'not-allowed'
    });
    
    if (checkbox) {
      Object.assign(checkbox.style, {
        opacity: '0.5',
        backgroundColor: '#f0f0f0',
        borderColor: '#ccc'
      });
    }
    
    if (input) input.disabled = true;
  }

  static resetStyles(item) {
    const checkbox = item.querySelector('.search-results__filters-checkbox');
    const input = item.querySelector('input');
    
    Object.assign(item.style, {
      opacity: '',
      pointerEvents: '',
      cursor: ''
    });
    
    if (checkbox) checkbox.style.opacity = '';
    if (input) input.disabled = false;
  }

  // Maintain content type selection state after AJAX updates
  static maintainContentTypeState() {
    const urlParams = new URLSearchParams(window.location.search);
    const currentType = urlParams.get('type') || '';
    
    const contentTypeFilters = document.querySelectorAll('[data-filter-type="content-type"]');
    contentTypeFilters.forEach(filter => {
      const input = filter.querySelector('input[type="radio"]');
      const checkbox = filter.querySelector('.search-results__filters-checkbox');
      
      if (input?.value === currentType) {
        filter.classList.add('active');
        checkbox?.classList.add('checked');
        input.checked = true;
      } else {
        filter.classList.remove('active');
        checkbox?.classList.remove('checked');
        input.checked = false;
      }
    });
  }

  // Update active facets display
  static renderActiveFacets(html) {
    const activeFacetElementSelectors = ['.active-facets-mobile', '.active-facets-desktop'];
    
    let hasUpdates = false;
    activeFacetElementSelectors.forEach((selector) => {
      const activeFacetsElement = html.querySelector(selector);
      const currentElement = document.querySelector(selector);
      if (activeFacetsElement && currentElement) {
        currentElement.innerHTML = activeFacetsElement.innerHTML;
        hasUpdates = true;
      }
    });

    if (hasUpdates) FacetFiltersForm.toggleActiveFacets(false);
  }

  // Update browser URL with new search parameters
  static updateURLHash(searchParams) {
    history.pushState({ searchParams }, '', `${window.location.pathname}${searchParams && '?'.concat(searchParams)}`);
  }

  static getSections() {
    return [{ section: document.getElementById('product-grid').dataset.id }];
  }
}

// Static configuration
Object.assign(FacetFiltersForm, {
  filterData: [],
  searchParamsInitial: window.location.search.slice(1),
  searchParamsPrev: window.location.search.slice(1)
});

// Handle filter pill removal
class FacetRemove extends HTMLElement {
  constructor() {
    super();
    this.initializeRemoveButton();
  }

  initializeRemoveButton() {
    const facetLink = this.querySelector('a');
    if (facetLink) {
      facetLink.setAttribute('role', 'button');
      facetLink.addEventListener('click', this.closeFilter.bind(this));
      facetLink.addEventListener('keyup', this.handleKeyUp.bind(this));
    }
  }

  handleKeyUp(event) {
    event.preventDefault();
    if (event.code.toUpperCase() === 'SPACE') {
      this.closeFilter(event);
    }
  }

  closeFilter(event) {
    event.preventDefault();
    const form = this.closest('facet-filters-form') || document.querySelector('facet-filters-form');
    if (form) form.onActiveFilterClick(event);
  }
}

// Mobile filters overlay management
class MobileFiltersManager {
  constructor() {
    this.filtersContainer = document.querySelector('.search-results__filters');
    this.init();
  }

  init() {
    this.bindEvents();
  }

  // Use event delegation for mobile interactions
  bindEvents() {
    document.addEventListener('click', this.handleClick.bind(this));
  }

  handleClick(event) {
    const target = event.target;
    
    if (target.closest('#mobileFiltersToggle')) {
      this.openFilters();
    } else if (target.closest('#mobileFiltersClose')) {
      event.preventDefault();
      this.closeFilters();
    } else if (target.closest('#mobileShowResults')) {
      event.preventDefault();
      this.closeFilters();
    } else if (target.closest('#mobileClearAllFilters')) {
      event.preventDefault();
      this.clearAllFilters();
    }
  }

  openFilters() {
    if (this.filtersContainer) {
      this.filtersContainer.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  closeFilters() {
    if (this.filtersContainer) {
      this.filtersContainer.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // Clear all filters and reset to default state
  clearAllFilters() {
    const inputs = document.querySelectorAll('.search-results__filters input[type="checkbox"], .search-results__filters input[type="radio"]');
    inputs.forEach(input => input.checked = false);

    const items = document.querySelectorAll('.search-results__filters-item');
    items.forEach(item => item.classList.remove('active'));
    
    const checkboxes = document.querySelectorAll('.search-results__filters-checkbox');
    checkboxes.forEach(checkbox => checkbox.classList.remove('checked'));
    
    this.setDefaultContentType();
    this.navigateToCleanUrl();
  }

  setDefaultContentType() {
    const allOption = document.querySelector('[data-filter-type="content-type"] input[value=""]');
    if (allOption) {
      allOption.checked = true;
      const parentLabel = allOption.closest('.search-results__filters-item');
      const checkbox = parentLabel?.querySelector('.search-results__filters-checkbox');
      
      parentLabel?.classList.add('active');
      checkbox?.classList.add('checked');
    }
  }

  navigateToCleanUrl() {
    const currentUrl = new URL(window.location);
    const params = new URLSearchParams();
    
    if (currentUrl.searchParams.get('q')) {
      params.set('q', currentUrl.searchParams.get('q'));
    }
    
    params.set('options[prefix]', 'last');
    params.set('sort_by', 'relevance');
    
    window.location.href = `${currentUrl.pathname}?${params.toString()}`;
  }
}

// Initialize desktop sorting dropdown
function initDesktopSorting() {
  const sortSelect = document.getElementById('SortBy');
  
  if (sortSelect && !sortSelect.hasEventListener) {
    sortSelect.addEventListener('change', function(e) {
      const form = this.closest('form');
      if (form) {
        const inputEvent = new Event('input', { bubbles: true });
        form.dispatchEvent(inputEvent);
      }
    });
    
    sortSelect.hasEventListener = true;
  }
}

// Initialize all components when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Register custom elements
  customElements.define('facet-filters-form', FacetFiltersForm);
  customElements.define('facet-remove', FacetRemove);
  
  // Initialize core functionality
  FacetFiltersForm.setListeners();
  new MobileFiltersManager();
  
  // Apply initial styles and state
  setTimeout(() => {
    if (typeof FacetFiltersForm !== 'undefined') {
      FacetFiltersForm.applyDisabledStyles();
      FacetFiltersForm.maintainContentTypeState();
    }
    initDesktopSorting();
  }, 100);
});