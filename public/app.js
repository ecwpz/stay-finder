const form = document.querySelector('#search-form');
const input = document.querySelector('#location');
const cards = document.querySelector('#cards');
const message = document.querySelector('#message');
const resultCount = document.querySelector('#result-count');
const listingsById = new Map();

try {
  window.savedStays.updateCount();
} catch (error) {
  message.textContent = `Could not load saved stays: ${error.message}`;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const search = input.value.trim();
  if (!search) return;

  searchListings(search);
});

async function searchListings(search, priceRange = null) {
  const params = new URLSearchParams({ q: search });
  if (priceRange) {
    params.set('minPrice', priceRange.minPrice);
    if (priceRange.maxPrice !== null) params.set('maxPrice', priceRange.maxPrice);
  }
  window.history.replaceState(null, '', `/?${params}`);

  cards.replaceChildren();
  resultCount.textContent = '';
  message.textContent = priceRange
    ? 'Loading all stays in the selected price range…'
    : 'Searching listings…';

  try {
    const response = await fetch(`/api/listings?${params}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not search listings.');

    if (result.length === 0) {
      message.textContent = priceRange
        ? 'No stays found in this price range for that location.'
        : 'No stays found. Try another city or neighborhood.';
      return;
    }

    message.textContent = '';
    resultCount.textContent = priceRange
      ? `${result.length} ${result.length === 1 ? 'stay' : 'stays'} in this price range`
      : `${result.length} ${result.length === 1 ? 'stay' : 'stays'} found`;
    listingsById.clear();
    for (const listing of result) listingsById.set(listing.id, listing);
    cards.replaceChildren(...result.map(window.savedStays.createCard));
  } catch (error) {
    message.textContent = error.message || 'Could not load listings. Please try again.';
  }
}

const initialParams = new URLSearchParams(window.location.search);
const initialSearch = initialParams.get('q');
if (initialSearch) {
  input.value = initialSearch;
  const minPrice = initialParams.get('minPrice');
  const maxPrice = initialParams.get('maxPrice');
  const priceRange = minPrice === null && maxPrice === null
    ? null
    : { minPrice, maxPrice };
  searchListings(initialSearch, priceRange);
}

cards.addEventListener('click', event => {
  const button = event.target.closest('.save-button');
  if (!button) return;

  const listing = listingsById.get(button.dataset.listingId);
  if (!listing) {
    message.textContent = 'Could not find this listing to save.';
    return;
  }

  try {
    const alreadySaved = button.getAttribute('aria-pressed') === 'true';
    if (alreadySaved) {
      window.savedStays.remove(listing.id);
      button.textContent = 'Save';
      button.setAttribute('aria-pressed', 'false');
      message.textContent = 'Removed from saved stays.';
    } else {
      window.savedStays.save(listing);
      button.textContent = 'Unsave';
      button.setAttribute('aria-pressed', 'true');
      message.textContent = 'Added to saved stays.';
    }
    window.savedStays.updateCount();
  } catch (error) {
    message.textContent = `Could not update saved stays: ${error.message}`;
  }
});
