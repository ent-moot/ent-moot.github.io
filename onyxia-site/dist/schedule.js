const timezone = document.querySelector('#timezone');
const times = document.querySelectorAll('.schedule time');

function updateSchedule() {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone.value,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  for (const time of times) {
    time.textContent = formatter.format(new Date(time.dateTime));
    time.nextElementSibling.textContent = timezone.value === 'Europe/Paris' ? '(CET)' : '(UK)';
  }
}

timezone.addEventListener('change', updateSchedule);
updateSchedule();
