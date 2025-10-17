
document.addEventListener('DOMContentLoaded', function () {
  initTabbedBlogs();
});

function initTabbedBlogs() {
  const tabbedBlogSections = document.querySelectorAll('.tabbed-articles');
  
  tabbedBlogSections.forEach(function(section) {
    const sectionId = section.dataset.id;
    
    const tabs = section.querySelectorAll('.blog-tab-' + sectionId);
    
    if (tabs.length > 0) {
      initTabs(section, sectionId);
      
      const activeTab = section.querySelector('.blog-tab-' + sectionId + '.active');
      if (activeTab) {
        const blockId = activeTab.dataset.blockId;
        const tag = activeTab.dataset.tag;
        
        loadArticles(section, blockId, tag);
      }
    } else {
      const blocks = section.querySelectorAll('.blog-content-' + sectionId);
      if (blocks.length > 0) {
        const firstBlock = blocks[0];
        const blockId = firstBlock.dataset.blockId;
        const tag = firstBlock.dataset.tag;
        
        firstBlock.classList.add('active');
        firstBlock.classList.add('active-tab-' + sectionId);
        
        loadArticles(section, blockId, tag);
        
        const navs = section.querySelectorAll('.tabbed-articles__nav-buttons');
        if (navs.length > 0) {
          const firstNav = section.querySelector('.swiper-nav-' + blockId);
          if (firstNav) {
            firstNav.classList.add('active');
          }
        }
      }
    }
  });
}

function initTabs(section, sectionId) {
  const tabs = section.querySelectorAll('.blog-tab-' + sectionId);
  const contents = section.querySelectorAll('.blog-content-' + sectionId);
  
  tabs.forEach(tab => {
    tab.addEventListener('click', function() {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => {
        c.classList.remove('active');
        c.classList.remove('active-tab-' + sectionId);
      });
      
      const blockId = tab.dataset.blockId;
      const tag = tab.dataset.tag;
      
      const navs = section.querySelectorAll('.tabbed-articles__nav-buttons');
      navs.forEach(nav => nav.classList.remove('active'));
      
      const activeNav = section.querySelector('.swiper-nav-' + blockId);
      if (activeNav) {
        activeNav.classList.add('active');
      }
      
      tab.classList.add('active');
      
      const activeContent = section.querySelector('.blog-content-' + sectionId + '[data-block-id="' + blockId + '"]');
      
      if (activeContent) {
        activeContent.classList.add('active');
        activeContent.classList.add('active-tab-' + sectionId);
        
        if (!activeContent.dataset.loaded) {
          loadArticles(section, blockId, tag);
          activeContent.dataset.loaded = 'true';
        }
      }
    });
  });
}

function loadArticles(section, blockId, tag) {
  const swiperContainer = document.getElementById('article-swiper-' + blockId);
  if (!swiperContainer) return;
  
  const articleList = document.getElementById('article-list-' + blockId);
  if (!articleList) return;
  
  const blogDatabaseId = section.dataset.blogDatabaseId;
  const accessToken = section.dataset.accessToken;
  const apiUrl = section.dataset.apiUrl;
  const limit = section.dataset.articlesLimit;
  
  const blogId = btoa(`gid://shopify/Blog/${blogDatabaseId}`);
  
  const query = `{
    blog(id: "${blogId}") {
      articles(first:${limit}, query: "tag:'${tag}'", sortKey: PUBLISHED_AT, reverse: true) {
        edges {
          node {
            title
            id
            onlineStoreUrl
            image {
              originalSrc
              altText
            }
            excerpt
          }
        }
      }
    }
  }`;
  
  fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': accessToken,
    },
    body: JSON.stringify({ query: query }),
  })
  .then(response => response.json())
  .then(data => {
    if (data.data && data.data.blog) {
      const articles = data.data.blog.articles.edges;
      
      const existingSlides = swiperContainer.querySelectorAll('swiper-slide');
      existingSlides.forEach(slide => slide.remove());
      
      if (articles.length === 0) {
        const noResultsSlide = document.createElement('swiper-slide');
        noResultsSlide.innerHTML = `<p>No articles found with tag "${tag}".</p>`;
        swiperContainer.appendChild(noResultsSlide);
        return;
      }
      
      articles.forEach(article => {
        const slide = document.createElement('swiper-slide');
        slide.innerHTML = `
          <div class="article-card-wrapper card-wrapper underline-links-hover">
            <div class="card article-card card--standard card--media" style="--ratio-percent: 60.24096385542169%;">
              <div class="card__inner color-scheme-2 gradient ratio" style="--ratio-percent: 60.24096385542169%;">
                <div class="article-card__image-wrapper card__media">
                  <div class="article-card__image media media--hover-effect">
                    <img 
                      src="${article.node.image.originalSrc}" 
                      alt="${article.node.title}" 
                      class="motion-reduce" 
                      loading="lazy" width="720" height="480">
                  </div>
                </div>
              </div>
              <div class="card__content">
                <div class="card__information">
                  <h3 class="card__heading h2">
                    <a href="${article.node.onlineStoreUrl}" class="full-unstyled-link">
                      ${article.node.title}
                    </a>
                  </h3>
                  <div class="article-card__info caption-with-letter-spacing h5">
                    <a class="link multicolumn_link" href="${article.node.onlineStoreUrl}">READ MORE</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
        
        swiperContainer.appendChild(slide);
      });
      
      if (swiperContainer.swiper) {
        swiperContainer.swiper.update();
      }
    } else {
      const errorSlide = document.createElement('swiper-slide');
      errorSlide.innerHTML = `<p>Error loading articles.</p>`;
      swiperContainer.appendChild(errorSlide);
      console.error('Error in API response:', data);
    }
  })
  .catch(error => {
    const errorSlide = document.createElement('swiper-slide');
    errorSlide.innerHTML = `<p>Error loading articles.</p>`;
    swiperContainer.appendChild(errorSlide);
    console.error('Error fetching articles:', error);
  });
}