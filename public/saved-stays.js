(() => {
  const storageKey = 'ship-it-by-noon.saved-stays';

  function isListing(value) {
    return value
      && typeof value.id === 'string'
      && typeof value.name === 'string'
      && (value.image === null || typeof value.image === 'string')
      && (value.price === null || (typeof value.price === 'number' && Number.isFinite(value.price)))
      && (value.rating === null || (typeof value.rating === 'number' && Number.isFinite(value.rating)))
      && typeof value.neighborhood === 'string'
      && typeof value.city === 'string';
  }

  function load() {
    const stored = localStorage.getItem(storageKey);
    if (stored === null) return [];

    const listings = JSON.parse(stored);
    if (!Array.isArray(listings) || listings.some(listing => !isListing(listing))) {
      throw new Error('Saved stays are not in a readable format.');
    }
    return listings;
  }

  function save(listing) {
    if (!isListing(listing)) throw new Error('This listing cannot be saved.');

    const listings = load();
    if (listings.some(saved => saved.id === listing.id)) return;
    localStorage.setItem(storageKey, JSON.stringify([listing, ...listings]));
  }

  function remove(id) {
    const listings = load().filter(listing => listing.id !== id);
    localStorage.setItem(storageKey, JSON.stringify(listings));
  }

  function isSaved(id) {
    return load().some(listing => listing.id === id);
  }

  function updateCount() {
    const count = load().length;
    for (const element of document.querySelectorAll('[data-saved-count]')) {
      element.textContent = count ? `(${count})` : '';
    }
    return count;
  }

  function createCard(listing) {
    const card = document.createElement('article');
    card.className = 'card';

    if (listing.image) {
      const image = document.createElement('img');
      image.src = listing.image;
      image.alt = listing.name;
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      card.append(image);
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const location = document.createElement('p');
    location.className = 'card-location';
    location.textContent = [listing.neighborhood, listing.city].filter(Boolean).join(' · ');

    const name = document.createElement('h3');
    name.textContent = listing.name;

    const details = document.createElement('div');
    details.className = 'card-details';

    const price = document.createElement('span');
    price.className = 'card-price';
    price.textContent = listing.price == null
      ? 'Price unavailable'
      : `$${listing.price.toFixed(2)} / night`;

    const rating = document.createElement('span');
    rating.className = 'card-rating';
    rating.textContent = listing.rating == null
      ? 'Not rated'
      : `★ ${listing.rating} / 100`;

    const saved = isSaved(listing.id);
    const button = document.createElement('button');
    button.className = 'save-button';
    button.type = 'button';
    button.dataset.listingId = listing.id;
    button.textContent = saved ? 'Unsave' : 'Save';
    button.setAttribute('aria-pressed', String(saved));

    const reviewButton = document.createElement('button');
    reviewButton.className = 'review-button';
    reviewButton.type = 'button';
    reviewButton.dataset.listingId = listing.id;
    reviewButton.dataset.listingName = listing.name;
    reviewButton.textContent = 'Add review';

    const actions = document.createElement('div');
    actions.className = 'card-actions';
    actions.append(button, reviewButton);

    details.append(price, rating);
    body.append(location, name, details, actions);
    card.append(body);
    return card;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('.review-button');
    if (!button) return;

    const params = new URLSearchParams({
      listingId: button.dataset.listingId,
      listingName: button.dataset.listingName
    });
    window.location.href = `/reviews.html?${params}`;
  });

  window.savedStays = { load, save, remove, isSaved, updateCount, createCard };
})();
