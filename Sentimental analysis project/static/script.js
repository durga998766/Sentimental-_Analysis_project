// Jab poora HTML load ho jaaye, tab yeh code chalao
document.addEventListener('DOMContentLoaded', () => {

    // HTML elements ko pakadna
    const topicInput = document.getElementById('topic-input');
    const searchButton = document.getElementById('search-button');
    const loadingDiv = document.getElementById('loading');
    const searchResultsDiv = document.getElementById('search-results');
    const analysisResultsDiv = document.getElementById('analysis-results');
    const chartCanvas = document.getElementById('sentimentChart');
    let sentimentChart = null; // Chart ko store karne ke liye

    // Search button dabane par
    searchButton.addEventListener('click', () => {
        const topic = topicInput.value;
        if (!topic) {
            alert("Please enter a topic.");
            return;
        }
        
        // Purane results saaf karna
        searchResultsDiv.innerHTML = '';
        analysisResultsDiv.classList.add('hidden');
        loadingDiv.classList.remove('hidden');

        // --- Step 1: Backend se '/search' API ko call karna ---
        fetch('/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ topic: topic })
        })
        .then(response => response.json())
        .then(data => {
            loadingDiv.classList.add('hidden');
            if (data.error) {
                searchResultsDiv.innerHTML = `<p style="color:red;">Error: ${data.error}</p>`;
                return;
            }

            // Search results (options) dikhana
            data.results.forEach(title => {
                const item = document.createElement('a');
                item.href = '#';
                item.className = 'result-item';
                item.textContent = title;
                // Jab user ek option par click karega
                item.onclick = (e) => {
                    e.preventDefault();
                    analyzeTopic(title); // Step 2 shuru
                };
                searchResultsDiv.appendChild(item);
            });
        })
        .catch(err => {
            loadingDiv.classList.add('hidden');
            searchResultsDiv.innerHTML = `<p style="color:red;">Network Error: ${err}</p>`;
        });
    });

    // --- Step 2: Jab user ek topic choose kare ---
    function analyzeTopic(title) {
        searchResultsDiv.innerHTML = '';
        loadingDiv.classList.remove('hidden');
        loadingDiv.textContent = `Analyzing '${title}'...`;

        // --- Backend se '/analyze' API ko call karna ---
        fetch('/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: title })
        })
        .then(response => response.json())
        .then(data => {
            loadingDiv.classList.add('hidden');
            loadingDiv.textContent = 'Searching...'; // Reset loading text

            if (data.error) {
                searchResultsDiv.innerHTML = `<p style="color:red;">Error: ${data.error}</p>`;
                return;
            }

            // Scores ko display karna
            const scores = data.scores;
            document.getElementById('result-title').textContent = `Analysis of: ${title}`;
            document.getElementById('score-pos').innerHTML = `Positive<br>${(scores.pos * 100).toFixed(2)}%`;
            document.getElementById('score-neu').innerHTML = `Neutral<br>${(scores.neu * 100).toFixed(2)}%`;
            document.getElementById('score-neg').innerHTML = `Negative<br>${(scores.neg * 100).toFixed(2)}%`;

            analysisResultsDiv.classList.remove('hidden');

            // Chart banana
            createOrUpdateChart(scores);
        })
        .catch(err => {
            loadingDiv.classList.add('hidden');
            searchResultsDiv.innerHTML = `<p style="color:red;">Network Error: ${err}</p>`;
        });
    }

    // --- Step 3: Chart banana ---
    function createOrUpdateChart(scores) {
        // Agar purana chart hai, toh use destroy karo
        if (sentimentChart) {
            sentimentChart.destroy();
        }

        const ctx = chartCanvas.getContext('2d');
        sentimentChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Positive', 'Neutral', 'Negative'],
                datasets: [{
                    label: 'Sentiment Score',
                    data: [scores.pos, scores.neu, scores.neg],
                    backgroundColor: [
                        'rgba(76, 175, 80, 0.7)',  // Green
                        'rgba(255, 193, 7, 0.7)',  // Amber
                        'rgba(244, 67, 54, 0.7)'   // Red
                    ],
                    borderColor: [
                        'rgba(76, 175, 80, 1)',
                        'rgba(255, 193, 7, 1)',
                        'rgba(244, 67, 54, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 1.0, // Y-axis 0 se 1 tak
                        ticks: { color: '#e0e0e0' }
                    },
                    x: {
                        ticks: { color: '#e0e0e0' }
                    }
                },
                plugins: {
                    legend: { display: false } // 'Sentiment Score' label hatana
                }
            }
        });
    }
});