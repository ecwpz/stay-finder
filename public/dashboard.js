const form = document.querySelector('#dashboard-form');
const input = document.querySelector('#location');
const message = document.querySelector('#message');
const card = document.querySelector('#dashboard-card');
const averagePrice = document.querySelector('#average-price');
const caption = document.querySelector('#dashboard-caption');
const chartSection = document.querySelector('#price-chart-section');
const chart = document.querySelector('#price-chart');

try {
  window.savedStays.updateCount();
} catch (error) {
  message.textContent = `Could not load saved stays: ${error.message}`;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const location = input.value.trim();
  if (!location) return;

  card.hidden = true;
  chartSection.hidden = true;
  chart.replaceChildren();
  message.textContent = 'Calculating average price…';

  try {
    const response = await fetch(`/api/average-price?q=${encodeURIComponent(location)}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not calculate the average price.');

    if (result.listingCount === 0 || result.averagePrice == null) {
      message.textContent = `No listings with a price were found for "${result.location}".`;
      return;
    }

    message.textContent = '';
    averagePrice.textContent = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(result.averagePrice);
    caption.textContent = `Based on ${result.listingCount} listings matching "${result.location}".`;
    card.hidden = false;
    renderPriceChart(result.priceRanges, result.location);
  } catch (error) {
    message.textContent = error.message || 'Could not load the average price. Please try again.';
  }
});

function renderPriceChart(priceRanges, location) {
  const maximumCount = Math.max(...priceRanges.map(range => range.count));

  for (const [index, range] of priceRanges.entries()) {
    const examplesId = `price-range-examples-${index}`;
    const params = new URLSearchParams({
      q: location,
      minPrice: String(range.minPrice)
    });
    if (range.maxPrice !== null) params.set('maxPrice', String(range.maxPrice));

    const barGroup = document.createElement('a');
    barGroup.className = 'chart-bar-group';
    barGroup.href = `/?${params}`;
    barGroup.setAttribute('aria-label', `${range.label}: ${range.count} listings. View all matching stays.`);
    barGroup.setAttribute('aria-describedby', examplesId);

    const barArea = document.createElement('div');
    barArea.className = 'chart-bar-area';

    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.height = `${Math.max(4, (range.count / maximumCount) * 100)}%`;
    barArea.append(bar);

    const count = document.createElement('span');
    count.className = 'chart-count';
    count.textContent = String(range.count);

    const label = document.createElement('span');
    label.className = 'chart-range-label';
    label.textContent = range.label;

    const tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip';
    tooltip.id = examplesId;

    const tooltipHeading = document.createElement('strong');
    tooltipHeading.textContent = `${range.label} · ${range.count} listings`;

    const examplesList = document.createElement('ul');
    for (const example of range.examples) {
      const item = document.createElement('li');
      item.textContent = `${example.name} — $${example.price.toFixed(2)} per night`;
      examplesList.append(item);
    }

    tooltip.append(tooltipHeading, examplesList);
    barGroup.append(barArea, count, label, tooltip);
    chart.append(barGroup);
  }

  chartSection.hidden = priceRanges.length === 0;
}
