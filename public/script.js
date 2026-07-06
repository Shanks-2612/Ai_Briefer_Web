/**
 * Daily AI Briefer Frontend Script
 */

// Format today's date for display
function getFormattedDate() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return new Date().toLocaleDateString('en-US', options);
}

// Helper to pre-fill the topic input and trigger generation or just focus
function setTopic(topicText) {
  const topicInput = document.getElementById('topicInput');
  topicInput.value = topicText;
  topicInput.focus();
}

// Main function to call backend and generate the briefing
async function generateBriefing(event) {
  if (event) event.preventDefault();

  const topicInput = document.getElementById('topicInput');
  const submitBtn = document.getElementById('submitBtn');
  const loader = document.getElementById('loader');
  const resultCard = document.getElementById('resultCard');
  const alertBanner = document.getElementById('alertBanner');

  const topic = topicInput.value.trim();
  if (!topic) return;

  // Reset UI states
  alertBanner.style.display = 'none';
  resultCard.style.display = 'none';
  loader.style.display = 'flex';
  submitBtn.disabled = true;

  try {
    const response = await fetch('/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ topic })
    });

    const data = await response.json();

    if (!response.ok) {
      // Custom handler for missing API key configuration
      if (data.error === 'API_KEY_MISSING') {
        showError(
          'API Key Required',
          `${data.message} <br><br><strong>Tip:</strong> Open the <code>.env</code> file in your project, replace <code>your_key_here</code> with your Google AI Studio API key, and restart your server.`,
          true
        );
      } else {
        showError('Briefing Generation Failed', data.message || data.error || 'Something went wrong. Please check server logs.');
      }
      return;
    }

    // Render results
    renderBriefing(topic, data.briefing);

  } catch (err) {
    console.error('Fetch error:', err);
    showError(
      'Network or Server Connection Failed', 
      'Could not connect to the backend server. Make sure the Node server is running (e.g. via npm run dev or node server.js).'
    );
  } finally {
    loader.style.display = 'none';
    submitBtn.disabled = false;
  }
}

// Display error banner to user
function showError(title, message, isWarning = false) {
  const alertBanner = document.getElementById('alertBanner');
  const alertTitle = document.getElementById('alertTitle');
  const alertMessage = document.getElementById('alertMessage');

  alertTitle.innerHTML = title;
  alertMessage.innerHTML = message;
  
  if (isWarning) {
    alertBanner.classList.add('warning');
  } else {
    alertBanner.classList.remove('warning');
  }
  
  alertBanner.style.display = 'flex';
  alertBanner.scrollIntoView({ behavior: 'smooth' });
}

// Render briefing data into the HTML
function renderBriefing(topic, briefing) {
  const resultCard = document.getElementById('resultCard');
  const briefingTopic = document.getElementById('briefingTopic');
  const briefingDate = document.getElementById('briefingDate');
  const briefingTitle = document.getElementById('briefingTitle');
  const updatesGrid = document.getElementById('updatesGrid');
  const insightText = document.getElementById('insightText');
  const actionText = document.getElementById('actionText');

  // Set topic, date, and main title
  briefingTopic.textContent = topic;
  briefingDate.textContent = getFormattedDate();
  briefingTitle.textContent = briefing.title || `Daily Briefing: ${topic}`;

  // Clear previous updates and inject new ones
  updatesGrid.innerHTML = '';
  const updates = briefing.updates || [];
  
  updates.forEach((updateText, index) => {
    const item = document.createElement('div');
    item.className = 'update-item';
    
    // Add sequential layout & indices
    item.innerHTML = `
      <div class="update-num">${index + 1}</div>
      <div class="update-text">${updateText}</div>
    `;
    updatesGrid.appendChild(item);
  });

  // Inject insight and action point
  insightText.textContent = briefing.insight || 'No specific insight available today.';
  actionText.textContent = briefing.actionPoint || 'Keep exploring this topic to find actionable steps.';

  // Show the card and scroll it into view
  resultCard.style.display = 'block';
  resultCard.scrollIntoView({ behavior: 'smooth' });
}

// Bind custom API helper link click handler
document.getElementById('resetEnvLink').addEventListener('click', (e) => {
  e.preventDefault();
  showError(
    'API Key Instructions',
    'To configure your Gemini API Key:<br>1. Visit <a href="https://aistudio.google.com/" target="_blank" style="color: var(--cyan); text-decoration: underline;">Google AI Studio</a> and get an API key.<br>2. Edit the <code>.env</code> file in the project folder.<br>3. Set <code>GEMINI_API_KEY=your_actual_key</code>.<br>4. Restart the server in your terminal.',
    true
  );
});
