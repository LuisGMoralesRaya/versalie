/**
 * Universal Swiper Carousel System
 * 
 * @description Centralized swiper system for all site carousels.
 * Auto-initializes any element with '.swiper-carousel' class.
 * 
 * @features
 * - Auto-initialization on page load
 * - Two configuration types: universal and predictive-search
 * - Responsive breakpoints
 * - Free mode with momentum
 * - Dual pagination (bullets + fraction)
 * - Touch and mousewheel support
 * 
 * @dependencies Swiper.js library
 * @version 1.0.0
 */

window.UniversalSwiper = (function() {
  
  // Universal swiper configuration (default)
  const UNIVERSAL_CONFIG = {
    slidesPerView: 1.5,
    spaceBetween: 16,
    freeMode: {
      enabled: true,
      momentum: true,
      momentumRatio: 0.8
    },
    mousewheel: {
      releaseOnEdges: true,
      forceToAxis: true,
      sensitivity: 1
    },
    touchEventsTarget: 'container',
    grabCursor: true,
    breakpoints: {
      0: {
        slidesPerView: 1.5,
        spaceBetween: 16
      },
      769: {
        slidesPerView: 2.5,
        spaceBetween: 20
      },
      1025: {
        slidesPerView: 3.5,
        spaceBetween: 20
      },
      1441: {
        slidesPerView: 4.5,
        spaceBetween: 20
      }
    }
  };

  // Predictive search swiper configuration
  const PREDICTIVE_CONFIG = {
    slidesPerView: 1.5,
    spaceBetween: 0,
    slidesOffsetAfter: 20,
    freeMode: {
      enabled: true,
      momentum: true,
      momentumRatio: 0.8
    },
    mousewheel: {
      releaseOnEdges: true,
      forceToAxis: true,
      sensitivity: 1
    },
    touchEventsTarget: 'container',
    grabCursor: true,
    breakpoints: {
      0: { 
        slidesPerView: 1.5,
        spaceBetween: 0,
        slidesOffsetAfter: 20
      },
      421: { 
        slidesPerView: 2.2,
        spaceBetween: 0,
        slidesOffsetAfter: 20
      },
      769: { 
        slidesPerView: 2.5,
        spaceBetween: 20,
        slidesOffsetAfter: 20
      },
      1025: { 
        slidesPerView: 3.5,
        spaceBetween: 20,
        slidesOffsetAfter: 90
      },
      1440: { 
        slidesPerView: 4.5,
        spaceBetween: 20,
        slidesOffsetAfter: 90
      }
    }
  };

  // Function to update fraction pagination
  function updateFractionPagination(swiper) {
    try {
      const paginationContainer = swiper.el.querySelector('.swiper-pagination-bullets');
      if (!paginationContainer) return;
      
      const bullets = paginationContainer.querySelectorAll('.swiper-pagination-bullet');
      const totalPages = bullets.length;
      let currentPage = 1;
      
      bullets.forEach((bullet, index) => {
        if (bullet.classList.contains('swiper-pagination-bullet-active')) {
          currentPage = index + 1;
        }
      });
      
      const fractionText = currentPage + ' / ' + totalPages;
      const fractionPagination = swiper.el.querySelector('.swiper-pagination-fraction');
      
      if (fractionPagination) {
        fractionPagination.textContent = fractionText;
      }
    } catch (error) {
      // Silently handle errors
    }
  }

  // Function to get configuration for a swiper element
  function getConfig(swiperElement) {
    // Check if it's a predictive search swiper
    if (swiperElement.dataset.swiperType === 'predictive-search') {
      return Object.assign({}, PREDICTIVE_CONFIG);
    }
    
    // Default to universal config
    return Object.assign({}, UNIVERSAL_CONFIG);
  }

  // Function to initialize a swiper
  function initSwiper(swiperElement) {
    if (!swiperElement || typeof Swiper === 'undefined' || swiperElement.swiper) {
      return null;
    }

    try {
      const config = getConfig(swiperElement);
      
      // Add navigation and pagination (always the same)
      config.navigation = {
        nextEl: swiperElement.querySelector('.swiper-button-next'),
        prevEl: swiperElement.querySelector('.swiper-button-prev'),
      };
      
      config.pagination = {
        el: swiperElement.querySelector('.swiper-pagination-bullets'),
        type: 'bullets',
        clickable: true,
      };
      
      config.on = {
        init: function() {
          updateFractionPagination(this);
        },
        slideChange: function() {
          updateFractionPagination(this);
        }
      };

      return new Swiper(swiperElement, config);
    } catch (error) {
      return null;
    }
  }

  // Function to initialize all swipers
  function initAllSwipers() {
    const elements = document.querySelectorAll('.swiper-carousel');
    const initializedSwipers = [];
    
    elements.forEach(element => {
      // Skip articles swipers - they have their own system
      if (element.dataset.swiperType === 'articles') {
        return;
      }
      
      const swiper = initSwiper(element);
      if (swiper) {
        initializedSwipers.push(swiper);
      }
    });
    
    return initializedSwipers;
  }

  // Simple auto-initialization
  function autoInit() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAllSwipers);
    } else {
      initAllSwipers();
    }
    
    setTimeout(initAllSwipers, 100);
  }

  // Public API
  return {
    init: initAllSwipers,
    autoInit: autoInit
  };
})();

// Auto-initialize
UniversalSwiper.autoInit();