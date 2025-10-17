window.dataLayer = window.dataLayer || [];
function gtag() {
  dataLayer.push(arguments);
}

// Initial, default consent state
gtag("consent", "default", {
  security_storage: "granted",
  functionality_storage: "granted",
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  personalization_storage: "denied",
});

// Load GTM
(function (w, d, s, l, i) {
  w[l] = w[l] || [];
  w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var f = d.getElementsByTagName(s)[0],
    j = d.createElement(s),
    dl = l != 'dataLayer' ? '&l=' + l : '';
  j.async = true;
  j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
  if (window.location.hostname.includes('.myshopify.com')) {
    j.src += '&gtm_auth=7DwgpYUaj4gvAHugt88AzA&gtm_preview=env-3&gtm_cookies_win=x';
  }
  f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer', 'GTM-WSPHT2V');

// Defined constants
const affiliation = 'versalie online store';
const siteBrand = 'Versalie';
const siteCountry = 'US';
const siteFranchise = 'Self Care';
const siteRegion = 'NA';

// Get hostname from a URL
function getHostName(url) {
  let hostName = '';
  try {
    const urlObj = new URL(url);
    hostName = urlObj.host
  }
  catch {
    // Pass
  }
  return hostName;
}

// Get Page Type
function getPageType(event) {
  let pageType = 'unknown';
  let pathComponents = event.context.document.location.pathname.split('/') || [];
  if (pathComponents.length < 2) {
    return pageType;
  }

  switch (pathComponents[1]) {
    case '':
      pageType = 'home';
      break;
    case 'blogs':
      pageType = 'blog';
      break;
    case 'cart':
      pageType = 'basket';
      break;
    case 'checkouts':
      pageType = 'checkout';
      break;
    case 'collections':
      pageType = 'product category';
      break;
    case 'pages':
      pageType = 'other';
      break;
    case 'products':
      pageType = 'product detail';
      break;
    case 'search':
      pageType = 'search';
      break;
    default:
      pageType = 'other';
  }

  return pageType;
}

function buildItemsArray(inputItemsArray) {
  let outputItemsArray = [];
  inputItemsArray.forEach((inputItem) => {
    if (Object.hasOwn(inputItem, 'variant')) { // Checkout context
      outputItem = {
        affiliation: affiliation,
        item_id: inputItem.variant?.sku,
        item_name: inputItem.title,
        item_variant: inputItem.variant?.title,
        price: inputItem.variant?.price?.amount,
        quantity: inputItem.quantity,
        sku: inputItem.variant?.sku,
      };
    }
    else if (Object.hasOwn(inputItem, 'merchandise')) { // Cart context
      outputItem = {
        affiliation: affiliation,
        item_id: inputItem.merchandise?.sku,
        item_name: inputItem.merchandise?.product?.title,
        item_variant: inputItem.merchandise?.title,
        price: inputItem.merchandise?.price?.amount,
        quantity: inputItem.quantity,
        sku: inputItem.merchandise?.sku,
      };
    }
    else if (Object.hasOwn(inputItem, 'productVariants')) { // Collection context
      outputItem = {
        affiliation: affiliation,
        item_id: inputItem.productVariants?.sku,
        item_name: inputItem.productVariants?.product.title,
        item_variant: inputItem.productVariants?.title,
        price: inputItem.productVariants?.price?.amount,
        quantity: 1,
        sku: inputItem.productVariants?.sku,
      };
    }
    else { // Product context
      outputItem = {
        affiliation: affiliation,
        item_id: inputItem.sku,
        item_name: inputItem.product?.title,
        item_variant: inputItem.title,
        price: inputItem.price?.amount,
        quantity: 1,
        sku: inputItem.sku,
      };
    }
    outputItemsArray.push(outputItem);
  });
  return outputItemsArray;
}

function buildCouponCodesString(inputDiscountApplications) {
  let outputCouponCodesArray = [];
  if (inputDiscountApplications instanceof Array) {
    inputDiscountApplications.forEach((inputDiscountApplication) => {
      if (Object.hasOwn(inputDiscountApplication, 'type') &&
          inputDiscountApplication.type === 'DISCOUNT_CODE') {
        outputCouponCodesArray.push(inputDiscountApplication.title);
      }
    });
  }
  return outputCouponCodesArray.join(',');
}

// analytics event handlers
const eventHandlers = [
  {
    event_name: "page_viewed",
    handler: (event) => {
      const pageType = getPageType(event);
      const customer = init.data.customer;
      window.dataLayer.push({
        event_data: null,
        page_data: null,
        user_data: null,
      });
      window.dataLayer.push({
        event: "page_view",
        event_data: {
          name: "page_view",
          identifier: event.id,
        },
        page_data: {
          page_id: event.context.document.location.href,
          page_name: event.context.document.title,
          page_referrer: event.context.document.referrer,
          page_type: pageType,
          page_url: event.context.document.location.href,
          site_brand: siteBrand,
          site_country: siteCountry,
          site_franchise: siteFranchise,
          site_region: siteRegion,
          user_login_state: customer?.id ? "authenticated" : "anonymous",
        },
        user_data: {
          user_id: customer?.id ?? "",
        },
      });
    },
  },
  {
    event_name: "checkout_completed",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "purchase",
        event_data: {
          identifier: event.id,
          name: "purchase",
        },
        ecommerce: {
          affiliation: affiliation,
          coupon: buildCouponCodesString(
            event.data?.checkout?.discountApplications
          ),
          currency: event.data?.checkout?.totalPrice?.currencyCode,
          items: buildItemsArray(event.data?.checkout?.lineItems),
          shipping: event.data?.checkout?.shippingLine?.price?.amount,
          tax: event.data?.checkout?.totalTax?.amount,
          transaction_id: event.data?.checkout?.order?.id,
          value: event.data?.checkout?.totalPrice?.amount,
        },
      });
    },
  },
  {
    event_name: "payment_info_submitted",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "add_payment_info",
        event_data: {
          identifier: event.id,
          name: "add_payment_info",
        },
        ecommerce: {
          coupon: buildCouponCodesString(event.data),
          currency: event.data?.checkout?.totalPrice?.currencyCode,
          items: buildItemsArray(event.data.checkout.lineItems),
          payment_method:
            event.data?.checkout?.transactions[0]?.paymentMethod?.name,
          value: event.data?.checkout?.totalPrice?.amount,
        },
      });
    },
  },
  {
    event_name: "checkout_shipping_info_submitted",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "add_shipping_info",
        event_data: {
          identifier: event.id,
          name: "add_shipping_info",
        },
        ecommerce: {
          coupon: buildCouponCodesString(
            event.data?.checkout?.discountApplications
          ),
          currency: event.data?.checkout?.totalPrice?.currencyCode,
          items: buildItemsArray(event.data?.checkout?.lineItems),
          shipping_tier:
            event.data?.checkout?.delivery?.selectedDeliveryOptions[0]?.title,
          value: event.data?.checkout?.totalPrice?.amount,
        },
      });
    },
  },
  {
    event_name: "checkout_address_info_submitted",
    handler: (event) => {
      // window.dataLayer.push({
      //   event: "checkout_address_info_submitted",
      //   timestamp: event.timestamp,
      //   id: event.id,
      //   token: event.data?.checkout?.token,
      //   url: event.context.document.location.href,
      //   client_id: event.clientId,
      //   email: event.data?.checkout?.email,
      //   phone: event.data?.checkout?.phone,
      //   first_name: event.data?.checkout?.shippingAddress?.firstName,
      //   last_name: event.data?.checkout?.shippingAddress?.lastName,
      //   address1: event.data?.checkout?.shippingAddress?.address1,
      //   address2: event.data?.checkout?.shippingAddress?.address2,
      //   city: event.data?.checkout?.shippingAddress?.city,
      //   country: event.data?.checkout?.shippingAddress?.country,
      //   countryCode: event.data?.checkout?.shippingAddress?.countryCode,
      //   province: event.data?.checkout?.shippingAddress?.province,
      //   provinceCode: event.data?.checkout?.shippingAddress?.provinceCode,
      //   zip: event.data?.checkout?.shippingAddress?.zip,
      //   orderId: event.data?.checkout?.order?.id,
      //   currency: event.data?.checkout?.currencyCode,
      //   subtotal: event.data?.checkout?.subtotalPrice?.amount,
      //   shipping: event.data?.checkout?.shippingLine?.price?.amount,
      //   value: event.data?.checkout?.totalPrice?.amount,
      //   tax: event.data?.checkout?.totalTax?.amount,
      // });
    },
  },
  {
    event_name: "checkout_contact_info_submitted",
    handler: (event) => {
      // window.dataLayer.push({
      //   event: "checkout_contact_info_submitted",
      //   timestamp: event.timestamp,
      //   id: event.id,
      //   token: event.data?.checkout?.token,
      //   url: event.context.document.location.href,
      //   client_id: event.clientId,
      //   email: event.data?.checkout?.email,
      //   phone: event.data?.checkout?.phone,
      //   first_name: event.data?.checkout?.shippingAddress?.firstName,
      //   last_name: event.data?.checkout?.shippingAddress?.lastName,
      //   address1: event.data?.checkout?.shippingAddress?.address1,
      //   address2: event.data?.checkout?.shippingAddress?.address2,
      //   city: event.data?.checkout?.shippingAddress?.city,
      //   country: event.data?.checkout?.shippingAddress?.country,
      //   countryCode: event.data?.checkout?.shippingAddress?.countryCode,
      //   province: event.data?.checkout?.shippingAddress?.province,
      //   provinceCode: event.data?.checkout?.shippingAddress?.provinceCode,
      //   zip: event.data?.checkout?.shippingAddress?.zip,
      //   orderId: event.data?.checkout?.order?.id,
      //   currency: event.data?.checkout?.currencyCode,
      //   subtotal: event.data?.checkout?.subtotalPrice?.amount,
      //   shipping: event.data?.checkout?.shippingLine?.price?.amount,
      //   value: event.data?.checkout?.totalPrice?.amount,
      //   tax: event.data?.checkout?.totalTax?.amount,
      // });
    },
  },
  {
    event_name: "product_added_to_cart",
    handler: (event) => {
      const pageType = getPageType(event);
      const customer = init.data.customer;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "add_to_cart",
        event_data: {
          identifier: event.id,
          name: "add_to_cart",
        },
        ecommerce: {
          currency: event.data?.cartLine?.cost?.totalAmount?.currencyCode,
          items: buildItemsArray([event.data?.cartLine]),
          value: event.data?.cartLine?.cost?.totalAmount?.amount,
        },
      });
    },
  },
  {
    event_name: "product_removed_from_cart",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "remove_from_cart",
        event_data: {
          identifier: event.id,
          name: "remove_from_cart",
        },
        ecommerce: {
          currency: event.data?.cartLine?.cost?.totalAmount?.currencyCode,
          items: buildItemsArray([event.data?.cartLine]),
          value: event.data?.cartLine?.cost?.totalAmount?.amount,
        },
      });
    },
  },
  {
    event_name: "cart_viewed",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "view_cart",
        event_data: {
          identifier: event.id,
          name: "view_cart",
        },
        ecommerce: {
          currency: event.data?.cart?.cost?.totalAmount?.currencyCode,
          items: buildItemsArray(event.data?.cart?.lines),
          value: event.data?.cart?.cost?.totalAmount?.amount,
        },
      });
    },
  },
  {
    event_name: "checkout_started",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "begin_checkout",
        event_data: {
          identifier: event.id,
          name: "begin_checkout",
        },
        ecommerce: {
          coupon: buildCouponCodesString(
            event.data?.checkout?.discountApplications
          ),
          currency: event.data?.checkout?.totalPrice?.currencyCode,
          items: buildItemsArray(event.data?.checkout?.lineItems),
          value: event.data?.checkout?.totalPrice?.amount,
        },
      });
    },
  },
  {
    event_name: "product_viewed",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "view_item",
        event_data: {
          identifier: event.id,
          name: "view_item",
        },
        ecommerce: {
          currency: event.data?.productVariant?.price?.currencyCode,
          items: buildItemsArray([event.data?.productVariant]),
          value: event.data?.productVariant?.price?.amount,
        },
      });
    },
  },
  {
    event_name: "search_submitted",
    handler: (event) => {
      const searchTerm = event.customData?.search_term || 
                        event.data?.search_term || 
                        event.data?.searchResult?.query || 
                        "";

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "search",
        event_data: {
          corrected_term: "",
          search_term: searchTerm,
          search_type: "site",
        },
      });
      console.log("Search Event Fired", {
        search_term: searchTerm,
        search_type: "site",
        event_debug: {
          customData: event.customData,
          data: event.data,
          full_event: event
        }
      });
    },
  },
  {
    event_name: "view_search_results_triggered",
    handler: (event) => {
      const searchTerm = event.customData?.search_term || "";
      const numberOfItems = event.customData?.number_of_items || 0;
      const facets = event.customData?.facets || "";
      const searchType = "site";

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "view_search_results",
        event_data: {
          facets: facets,
          number_of_items: numberOfItems,
          search_term: searchTerm,
          search_type: searchType,
        },
      });
      
      console.log("View Search Results Event Fired", {
        search_term: searchTerm,
        number_of_items: numberOfItems,
        facets: facets,
        search_type: searchType,
        event_debug: {
          customData: event.customData,
          data: event.data,
          full_event: event
        }
      });
    },
  },
  {
    event_name: "collection_viewed",
    handler: (event) => {
      const pageType = getPageType(event);
      const listType = pageType === "search" ? "search_results" : "cards";
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null, ecommerce: null });
      window.dataLayer.push({
        event: "view_item_list",
        event_data: {
          identifier: event.id,
          name: "view_item_list",
        },
        ecommerce: {
          items: buildItemsArray(event.data?.collection?.productVariants),
          item_list_id: event.data?.collection?.id,
          item_list_name: event.data?.collection?.title,
          list_type: listType,
        },
      });
    },
  },
  {
    event_name: "form_submitted",
    handler: (event) => {
      const customer = init.data.customer;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "form_submitted",
        page_data: {
          user_login_state: customer?.id ? "authenticated" : "anonymous",
        },
        event_data: {
          identifier: event.data?.element?.id,
          name: event.data?.element?.id,
          type: 'footer',
        },
        user_data: {
          user_id: customer?.id || "",
          event_form_hashemail: "",
        },
      });
    },
  },
  {
    event_name: "clicked",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "click",
        event_data: {
          identifier: event.id,
          name: event.name,
          link_classes: "",
          link_id: event.data?.element?.id,
          link_text: event.data?.element?.value,
          link_url: event.data?.element?.href,
          // link_hostname: new URL(event.data?.element?.href).host,
          link_hostname: getHostName(event.data?.element?.href),
          outbound: false,
          protocol: "https",
        },
      });
    },
  },
  {
    event_name: "wheel_link_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "exit_to_wheel",
        event_data: {
          identifier: event.id,
          name: event.customData?.name ?? event.name,
          link_classes: event.customData?.classList,
          link_id: event.customData?.id,
          link_text: event.customData?.innerText,
          link_url: event.customData?.url,
          link_hostname: getHostName(event.customData?.url),
          protocol: "https",
        },
      });
    },
  },
  {
    event_name: "return_to_care_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "back_to_care",
        event_data: {
          identifier: event.id,
          name: event.customData?.name ?? event.name,
          link_classes: event.customData?.classList,
          link_id: event.customData?.id,
          link_text: event.customData?.innerText,
          link_url: event.customData?.url,
          link_hostname: getHostName(event.customData?.url),
          protocol: "https",
        },
      });
    },
  },
  {
    event_name: "telehealth_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "telehealth_click",
        event_data: {
          identifier: event.id,
          name: event.name,
          link_classes: "",
          link_id: event.data?.element?.id,
          link_text: event.data?.element?.value,
          link_url: event.data?.element?.href,
          // link_hostname: new URL(event.data?.element?.href).host,
          link_hostname: getHostName(event.data?.element?.href),
          outbound: false,
          protocol: "https",
        },
      });
    },
  },
  {
    event_name: "propagate_data_layer_event",
    handler: (event) => {
      if (event?.customData?.dataLayerEvent) {
        const dataLayerEvent = JSON.parse(event.customData.dataLayerEvent);
        if(dataLayerEvent){
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push(dataLayerEvent);
        }
      }
    },
  },
  {
    event_name: "form_start",
    handler: (event) => {
      const customer = init.data.customer;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "form_start",
        event_data: {
          identifier: event.customData?.identifier,
          name: event.customData?.name,
          type: event.customData?.type,
        },
      });
    },
  },
  {
    event_name: "form_complete",
    handler: (event) => {
      const customer = init.data.customer;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "form_complete",
        page_data: {
          user_login_state: customer?.id ? "authenticated" : "anonymous",
        },
        event_data: {
          identifier: event.data?.element?.id,
          name: event.data?.element?.id,
          type: 'footer',
        },
        user_data: {
          user_id: customer?.id || "",
          event_form_hashemail: "",
        },
      });
    },
  },
  {
    event_name: "form_error",
    handler: (event) => {
      const customer = init.data.customer;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "form_error",
        event_data: {
          error_message: event.customData?.error_message,
          identifier: event.customData?.identifier,
          name: event.customData?.name,
          type: event.customData?.type,
        },
      });
    },
  },
  {
    event_name: "subscribe",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "subscribe",
        event_data: event?.customData,
      });
    },
  },
  {
    event_name: "select_content",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "select_content",
        event_data: event?.customData,
      });
    },
  },
  {
    event_name: "view_content_list",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "view_content_list",
        event_data: event?.customData,
      });
    },
  },
  {
    event_name: "view_content",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "view_content",
        event_data: event?.customData,
      });
    },
  },
  {
    event_name: "share",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "share",
        event_data: event?.customData || {},
      });
    },
  },
  {
    event_name: "find_care_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "find_care_click",
        event_data: {
          identifier: event.data?.element?.id || event.customData?.identifier || 'find_care_link',
          name: 'care_directory_find_care_click',
          link_classes: event.data?.element?.className || event.customData?.link_classes || '',
          link_id: event.data?.element?.id || event.customData?.link_id || '',
          link_text: event.data?.element?.innerText || event.customData?.link_text || '',
          link_url: event.data?.element?.href || event.customData?.link_url || '',
          link_hostname: getHostName(event.data?.element?.href || event.customData?.link_url || ''),
          outbound: false,
          protocol: "https"
        }
      });
    },
  },
  {
    event_name: "view_care_listing",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "view_content_list",
        event_data: {
          list_type: 'care_directory_service_cards',
          identifier: event.data?.element?.id || event.customData?.identifier || 'service_card',
          name: 'care_directory_listing_view'
        }
      });
    },
  },
  {
    event_name: "visit_care_link",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "visit_care_click",
        event_data: {
          identifier: event.data?.element?.id || event.customData?.identifier || 'service_card',
          name: 'care_directory_visit_care_click',
          link_classes: event.data?.element?.className || event.customData?.link_classes || '',
          link_id: event.data?.element?.id || event.customData?.link_id || '',
          link_text: event.data?.element?.innerText || event.customData?.link_text || '',
          link_url: event.data?.element?.href || event.customData?.link_url || '',
          link_hostname: getHostName(event.data?.element?.href || event.customData?.link_url || ''),
          outbound: true,
          protocol: "https"
        }
      });
    },
  },
  {
    event_name: "care_vendor_exit",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "click",
        event_data: {
          identifier: event.data?.element?.id || event.customData?.identifier || 'modal_confirm',
          name: 'care_directory_vendor_exit',
          link_classes: event.data?.element?.className || event.customData?.link_classes || '',
          link_id: event.data?.element?.id || event.customData?.link_id || '',
          link_text: event.data?.element?.innerText || event.customData?.link_text || '',
          link_url: event.data?.element?.href || event.customData?.link_url || '',
          link_hostname: getHostName(event.data?.element?.href || event.customData?.link_url || ''),
          outbound: true,
          protocol: "https"
        }
      });
    },
  },
  {
    event_name: "return_to_care_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push({
        event: "click",
        event_data: {
          identifier: event.data?.element?.id || event.customData?.identifier || 'stay-button',
          name: 'care_directory_back_to_care',
          link_classes: event.data?.element?.className || event.customData?.link_classes || '',
          link_id: event.data?.element?.id || event.customData?.link_id || '',
          link_text: event.data?.element?.innerText || event.customData?.link_text || 'No, Go Back',
          link_url: event.data?.element?.href || event.customData?.link_url || window.location.href,
          link_hostname: window.location.hostname,
          outbound: false,
          protocol: "https"
        }
      });
    },
  },
  {
    event_name: "custom_yieldify_impression",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push(event?.customData);
    },
  },
  {
    event_name: "custom_yieldify_click",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push(event?.customData);
    },
  },
  {
    event_name: "custom_yieldify_form_submit",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push(event?.customData);
    },
  },
  {
    event_name: "custom_yieldify_close",
    handler: (event) => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event_data: null });
      window.dataLayer.push(event?.customData);
    },
  },
];

const disabledEvents = [
  "checkout_address_info_submitted",
  "checkout_contact_info_submitted",
  // "search_submitted",
  // "checkout_completed",
  // "payment_info_submitted",
  // "checkout_shipping_info_submitted",
  // "checkout_address_info_submitted",
  // "checkout_contact_info_submitted",
  // "checkout_started",
  // "product_added_to_cart",
  // "product_removed_from_cart",
  // "cart_viewed",
  // "page_viewed",
  // "product_viewed",
  // "collection_viewed",
  // "clicked",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const delaysInMillis = {
  checkout_started: 200,
  checkout_address_info_submitted: 200,
  checkout_contact_info_submitted: 200,
  search_submitted: 200,
  view_search_results_triggered: 200,
  checkout_completed: 200,
  payment_info_submitted: 200,
  checkout_shipping_info_submitted: 200,
  product_added_to_cart: 200,
  product_removed_from_cart: 200,
  cart_viewed: 200,
  product_viewed: 200,
  collection_viewed: 200,
  clicked: 200,
  telehealth_click: 200,
  wheel_link_click: 200,
  form_complete: 200,
  form_submitted: 200,
  view_care_listing: 200,
  visit_care_link: 200,
  care_vendor_exit: 200,
  return_to_care_click: 200,
  find_care_click: 200,
  share: 200
};


const delayHandler = async (event_name) => {
  const delay = delaysInMillis[event_name];
  if (delay) {
    await sleep(delay);
  }
};

// analytics handlets middleware interceptor
const middleware = (handler, event_name) => {
  return async (event) => {
    await delayHandler(event_name);
    if (!disabledEvents.includes(event_name)) {
      console.log("Shopify Event", { event_name, event });
      // localStorage.setItem(event_name, JSON.stringify(event));
      handler(event);
      console.log("DataLayer", { dataLayer: window.dataLayer });
    } else {
      // console.log("Inactive Customer Event", { event_name, event });
    }
  };
};

// subscribe to events
eventHandlers.forEach(({ event_name, handler }) => {
  analytics.subscribe(event_name, middleware(handler, event_name));
});


// Customer Privacy API integration
let customerPrivacyStatus = init.customerPrivacy;
api.customerPrivacy.subscribe('visitorConsentCollected', (event) => {
  customerPrivacyStatus = event.customerPrivacy;
  console.log("Customer Privacy API Status", customerPrivacyStatus);
  gtag("consent", "update", {
    security_storage: "granted",
    functionality_storage: "granted",
    analytics_storage: customerPrivacyStatus.analyticsProcessingAllowed ? "granted" : "denied",
    ad_storage: customerPrivacyStatus.marketingAllowed ? "granted" : "denied",
    ad_user_data: customerPrivacyStatus.marketingAllowed ? "granted" : "denied",
    ad_personalization: customerPrivacyStatus.marketingAllowed ? "granted" : "denied",
    personalization_storage: customerPrivacyStatus.preferencesProcessingAllowed ? "granted" : "denied",
  });
  dataLayer.push({
    event: "OneTrustGroupsUpdated"
  });
})