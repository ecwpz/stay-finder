const cards = document.querySelector('#cards');
const message = document.querySelector('#message');

try {
  const listings = window.savedStays.load();
  window.savedStays.updateCount();

  if (listings.length === 0) {
    message.textContent = 'No saved stays yet. Browse listings and choose “Save” to add one.';
  } else {
    message.textContent = '';
    cards.replaceChildren(...listings.map(window.savedStays.createCard));
  }
} catch (error) {
  message.textContent = `Could not load saved stays: ${error.message}`;
}

cards.addEventListener('click', event => {
  const button = event.target.closest('.save-button');
  if (!button) return;

  try {
    window.savedStays.remove(button.dataset.listingId);
    button.closest('.card').remove();
    if (window.savedStays.updateCount() === 0) {
      message.textContent = 'No saved stays yet. Browse listings and choose “Save” to add one.';
    }
  } catch (error) {
    message.textContent = `Could not update saved stays: ${error.message}`;
  }
});
