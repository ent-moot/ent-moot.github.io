const battlegrounds = [
  { id: 'warsong', title: 'Warsong Gultch', image: 'WarsongGultch.png' },
  { id: 'arathi', title: 'Arathi Basin', image: 'ArathiBasin.png' },
  { id: 'darkspear', title: 'Darkspear Island', image: 'DarkspearIsland.png' },
];
const pointInputs = [...document.querySelectorAll('.settings-fields input')];
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const template = document.querySelector('#battleground-template');
const container = document.querySelector('.battlegrounds');

function updateCard(card) {
  const values = Object.fromEntries([...card.querySelectorAll('input')].map(input => [
    input.dataset.field, input.type === 'checkbox' ? input.checked : Number(input.value),
  ]));
  card.querySelectorAll('input[type="range"]').forEach(input => {
    const unit = input.dataset.field === 'win' ? '%' : ' min';
    input.previousElementSibling.value = `${number.format(input.value)}${unit}`;
    input.setAttribute('aria-valuetext', `${input.value}${unit}`);
    input.style.setProperty('--fill', `${(input.value - input.min) / (input.max - input.min) * 100}%`);
  });
  card.classList.toggle('call-to-arms', values.cta);
  if (!pointInputs.every(input => input.validity.valid)) {
    card.querySelector('.total').value = '—';
    card.querySelector('.match-summary').textContent = 'Enter valid point settings below.';
    return;
  }
  const [win, loss, bonusWin, bonusLoss] = pointInputs.map(input => Number(input.value));
  const chance = values.win / 100;
  const average = chance * (win + (values.cta ? bonusWin : 0))
    + (1 - chance) * (loss + (values.cta ? bonusLoss : 0));
  const matches = 60 / (values.queue + values.battle);
  card.querySelector('.total').value = number.format(average * matches);
  card.querySelector('.match-summary').textContent = `${number.format(average)} points / match · ${number.format(matches)} matches / hr`;
}

for (const battleground of battlegrounds) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.style.setProperty('--art', `url("background-images/${battleground.image}")`);
  const heading = card.querySelector('h2');
  heading.id = battleground.id;
  heading.textContent = battleground.title;
  card.setAttribute('aria-labelledby', battleground.id);
  card.querySelectorAll('input').forEach(input => {
    input.id = `${battleground.id}-${input.dataset.field}`;
    const output = input.previousElementSibling;
    if (output?.tagName === 'OUTPUT') output.htmlFor = input.id;
  });
  card.addEventListener('input', () => updateCard(card));
  container.append(card);
  updateCard(card);
}

function updateAll() {
  container.querySelectorAll('.battleground').forEach(updateCard);
}
pointInputs.forEach(input => input.addEventListener('input', updateAll));
document.querySelector('#reset').addEventListener('click', () => {
  pointInputs.forEach(input => { input.value = input.defaultValue; });
  updateAll();
});
