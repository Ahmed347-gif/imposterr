// إدارة الكلمات والفئات
class WordManager {
    constructor() {
        this.categories = ['أماكن', 'شخصيات', 'أفلام', 'أشياء', 'حيوانات', 'ألعاب'];
        this.words = {};
        this.loadFromStorage();
        this.initDefaultWords();
    }
    
    loadFromStorage() {
        const savedCategories = localStorage.getItem('spyGameCategories');
        const savedWords = localStorage.getItem('spyGameWords');
        
        if (savedCategories) {
            this.categories = JSON.parse(savedCategories);
        }
        
        if (savedWords) {
            this.words = JSON.parse(savedWords);
        }
    }
    
    saveToStorage() {
        localStorage.setItem('spyGameCategories', JSON.stringify(this.categories));
        localStorage.setItem('spyGameWords', JSON.stringify(this.words));
    }
    
    initDefaultWords() {
        // إذا لم توجد كلمات، نقوم بتهيئة بعض الكلمات الافتراضية
        if (Object.keys(this.words).length === 0) {
            this.words = {
                'أماكن': ['جبل', 'مطعم', 'مدرسة', 'مستشفى', 'مطار', 'سوق', 'حديقة', 'شاطئ'],
                'شخصيات': ['طبيب', 'مهندس', 'معلم', 'شرطي', 'رياضي', 'فنان', 'موسيقي', 'طاهي'],
                'أفلام': ['رعب', 'كوميديا', 'أكشن', 'دراما', 'خيال علمي', 'رسوم متحركة'],
                'أشياء': ['قلم', 'كتاب', 'سيارة', 'هاتف', 'كمبيوتر', 'نظارة', 'ساعة'],
                'حيوانات': ['أسد', 'فيل', 'زرافة', 'دولفين', 'نمر', 'قرد', 'طائر'],
                'ألعاب': ['كرة قدم', 'تنس', 'شطرنج', 'بلياردو', 'كرة سلة']
            };
            this.saveToStorage();
        }
    }
    
    addCategory(categoryName) {
        if (!this.categories.includes(categoryName)) {
            this.categories.push(categoryName);
            this.words[categoryName] = [];
            this.saveToStorage();
            return true;
        }
        return false;
    }
    
    deleteCategory(categoryName) {
        const index = this.categories.indexOf(categoryName);
        if (index !== -1) {
            this.categories.splice(index, 1);
            delete this.words[categoryName];
            this.saveToStorage();
            return true;
        }
        return false;
    }
    
    addWord(category, word) {
        if (this.words[category]) {
            if (!this.words[category].includes(word)) {
                this.words[category].push(word);
                this.saveToStorage();
                return true;
            }
        }
        return false;
    }
    
    editWord(category, oldWord, newWord) {
        if (this.words[category]) {
            const index = this.words[category].indexOf(oldWord);
            if (index !== -1) {
                this.words[category][index] = newWord;
                this.saveToStorage();
                return true;
            }
        }
        return false;
    }
    
    deleteWord(category, word) {
        if (this.words[category]) {
            const index = this.words[category].indexOf(word);
            if (index !== -1) {
                this.words[category].splice(index, 1);
                this.saveToStorage();
                return true;
            }
        }
        return false;
    }
    
    getRandomWord(category = 'random') {
        let selectedCategory = category;
        
        if (category === 'random') {
            // اختيار فئة عشوائية
            const availableCategories = this.categories.filter(cat => 
                this.words[cat] && this.words[cat].length > 0
            );
            
            if (availableCategories.length === 0) {
                return { word: 'كلمة', category: 'عام' };
            }
            
            selectedCategory = availableCategories[Math.floor(Math.random() * availableCategories.length)];
        }
        
        if (!this.words[selectedCategory] || this.words[selectedCategory].length === 0) {
            return { word: 'كلمة', category: selectedCategory };
        }
        
        const words = this.words[selectedCategory];
        const randomWord = words[Math.floor(Math.random() * words.length)];
        
        return { word: randomWord, category: selectedCategory };
    }
    
    getAllWords() {
        return this.words;
    }
    
    getCategories() {
        return this.categories;
    }
}

// إدارة اللعبة
class GameManager {
    constructor() {
        this.wordManager = new WordManager();
        this.players = [];
        this.impostors = [];
        this.currentPlayerIndex = 0;
        this.roundTime = 60;
        this.timeLeft = 60;
        this.timerInterval = null;
        this.currentWord = '';
        this.currentCategory = '';
        this.votes = {};
        this.gameStarted = false;
        this.initEventListeners();
        this.updateCategoriesDropdowns();
        this.renderPlayers();
        this.renderCategories();
        this.renderWords();
    }
    
    initEventListeners() {
        // عدد اللاعبين
        document.getElementById('decrease-players').addEventListener('click', () => this.changePlayerCount(-1));
        document.getElementById('increase-players').addEventListener('click', () => this.changePlayerCount(1));
        document.getElementById('player-count').addEventListener('change', (e) => this.setPlayerCount(e.target.value));
        
        // بدء اللعبة
        document.getElementById('start-game').addEventListener('click', () => this.startGame());
        document.getElementById('manage-words').addEventListener('click', () => this.showScreen('words-screen'));
        
        // إدارة الكلمات
        document.getElementById('back-to-main').addEventListener('click', () => this.showScreen('main-screen'));
        document.getElementById('add-category-btn').addEventListener('click', () => this.addCategory());
        document.getElementById('add-word-btn').addEventListener('click', () => this.addWord());
        
        // شاشة اللعب
        document.getElementById('next-player').addEventListener('click', () => this.nextPlayer());
        
        // شاشة التصويت
        document.getElementById('submit-vote').addEventListener('click', () => this.submitVote());
        document.getElementById('show-results').addEventListener('click', () => this.showResults());
        
        // شاشة النتائج
        document.getElementById('play-again').addEventListener('click', () => this.playAgain());
        document.getElementById('back-to-main-from-results').addEventListener('click', () => {
            this.showScreen('main-screen');
        });
        
        // موجز اللعبة
        document.getElementById('close-summary').addEventListener('click', () => {
            document.getElementById('game-summary').style.display = 'none';
        });
        
        // أصوات الانتقال
        document.addEventListener('click', () => {
            const sound = document.getElementById('transition-sound');
            sound.currentTime = 0;
            sound.play().catch(e => console.log("لم يتم تشغيل الصوت: ", e));
        }, { once: false });
        
        // عند تحميل الصفحة، عرض موجز اللعبة
        setTimeout(() => {
            document.getElementById('game-summary').style.display = 'block';
        }, 2000);
    }
    
    changePlayerCount(change) {
        const playerCountInput = document.getElementById('player-count');
        let currentValue = parseInt(playerCountInput.value);
        currentValue += change;
        
        if (currentValue < 3) currentValue = 3;
        if (currentValue > 12) currentValue = 12;
        
        playerCountInput.value = currentValue;
        this.renderPlayers();
    }
    
    setPlayerCount(count) {
        let playerCount = parseInt(count);
        
        if (playerCount < 3) playerCount = 3;
        if (playerCount > 12) playerCount = 12;
        
        document.getElementById('player-count').value = playerCount;
        this.renderPlayers();
    }
    
    renderPlayers() {
        const playerCount = parseInt(document.getElementById('player-count').value);
        const playersDisplay = document.getElementById('players-display');
        playersDisplay.innerHTML = '';
        
        for (let i = 1; i <= playerCount; i++) {
            const playerTag = document.createElement('div');
            playerTag.className = 'player-tag';
            playerTag.innerHTML = `<i class="fas fa-user"></i> لاعب ${i}`;
            playersDisplay.appendChild(playerTag);
        }
        
        // تحديث عرض اللاعبين في اللعبة أيضًا
        this.players = Array.from({length: playerCount}, (_, i) => ({
            id: i + 1,
            name: `لاعب ${i + 1}`,
            isImpostor: false,
            votedFor: null,
            votes: 0
        }));
    }
    
    updateCategoriesDropdowns() {
        const categories = this.wordManager.getCategories();
        const categorySelectors = [
            document.getElementById('category'),
            document.getElementById('new-word-category')
        ];
        
        categorySelectors.forEach(selector => {
            if (selector) {
                // حفظ القيمة المحددة حالياً
                const currentValue = selector.value;
                selector.innerHTML = `<option value="random">عشوائي</option>`;
                
                categories.forEach(category => {
                    const option = document.createElement('option');
                    option.value = category;
                    option.textContent = category;
                    selector.appendChild(option);
                });
                
                // استعادة القيمة المحددة إن كانت موجودة
                if (categories.includes(currentValue)) {
                    selector.value = currentValue;
                }
            }
        });
    }
    
    renderCategories() {
        const categoriesList = document.getElementById('categories-list');
        categoriesList.innerHTML = '';
        
        const categories = this.wordManager.getCategories();
        categories.forEach(category => {
            const categoryTag = document.createElement('div');
            categoryTag.className = 'category-tag';
            categoryTag.innerHTML = `
                <span>${category}</span>
                <button class="delete-category" data-category="${category}">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            categoriesList.appendChild(categoryTag);
        });
        
        // إضافة مستمعين للأزرار الجديدة
        document.querySelectorAll('.delete-category').forEach(button => {
            button.addEventListener('click', (e) => {
                const category = e.currentTarget.getAttribute('data-category');
                this.deleteCategory(category);
            });
        });
    }
    
    renderWords() {
        const wordsList = document.getElementById('words-list');
        wordsList.innerHTML = '';
        
        const allWords = this.wordManager.getAllWords();
        const categories = this.wordManager.getCategories();
        
        categories.forEach(category => {
            if (allWords[category] && allWords[category].length > 0) {
                allWords[category].forEach(word => {
                    const wordItem = document.createElement('div');
                    wordItem.className = 'word-item';
                    wordItem.innerHTML = `
                        <span>${word}</span>
                        <div class="word-actions">
                            <span class="category-badge">${category}</span>
                            <button class="edit-word" data-category="${category}" data-word="${word}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="delete-word" data-category="${category}" data-word="${word}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    `;
                    wordsList.appendChild(wordItem);
                });
            }
        });
        
        // إضافة مستمعين للأزرار الجديدة
        document.querySelectorAll('.edit-word').forEach(button => {
            button.addEventListener('click', (e) => {
                const category = e.currentTarget.getAttribute('data-category');
                const word = e.currentTarget.getAttribute('data-word');
                this.editWord(category, word);
            });
        });
        
        document.querySelectorAll('.delete-word').forEach(button => {
            button.addEventListener('click', (e) => {
                const category = e.currentTarget.getAttribute('data-category');
                const word = e.currentTarget.getAttribute('data-word');
                this.deleteWord(category, word);
            });
        });
    }
    
    addCategory() {
        const newCategoryInput = document.getElementById('new-category');
        const categoryName = newCategoryInput.value.trim();
        
        if (categoryName === '') {
            alert('يرجى إدخال اسم الفئة');
            return;
        }
        
        if (this.wordManager.addCategory(categoryName)) {
            newCategoryInput.value = '';
            this.updateCategoriesDropdowns();
            this.renderCategories();
            this.renderWords();
        } else {
            alert('هذه الفئة موجودة مسبقاً');
        }
    }
    
    deleteCategory(categoryName) {
        if (confirm(`هل أنت متأكد من حذف فئة "${categoryName}"؟ سيتم حذف جميع الكلمات فيها أيضاً.`)) {
            this.wordManager.deleteCategory(categoryName);
            this.updateCategoriesDropdowns();
            this.renderCategories();
            this.renderWords();
        }
    }
    
    addWord() {
        const newWordInput = document.getElementById('new-word');
        const categorySelect = document.getElementById('new-word-category');
        
        const word = newWordInput.value.trim();
        const category = categorySelect.value;
        
        if (word === '') {
            alert('يرجى إدخال كلمة');
            return;
        }
        
        if (category === 'random') {
            alert('يرجى اختيار فئة محددة');
            return;
        }
        
        if (this.wordManager.addWord(category, word)) {
            newWordInput.value = '';
            this.renderWords();
        } else {
            alert('هذه الكلمة موجودة مسبقاً في هذه الفئة');
        }
    }
    
    editWord(category, oldWord) {
        const newWord = prompt(`تعديل الكلمة "${oldWord}" في فئة "${category}":`, oldWord);
        
        if (newWord && newWord.trim() !== '') {
            if (this.wordManager.editWord(category, oldWord, newWord.trim())) {
                this.renderWords();
            }
        }
    }
    
    deleteWord(category, word) {
        if (confirm(`هل أنت متأكد من حذف كلمة "${word}" من فئة "${category}"؟`)) {
            this.wordManager.deleteWord(category, word);
            this.renderWords();
        }
    }
    
    showScreen(screenId) {
        // إخفاء جميع الشاشات
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        
        // عرض الشاشة المطلوبة
        document.getElementById(screenId).classList.add('active');
        
        // إذا كانت شاشة اللعبة، نبدأ المؤقت
        if (screenId === 'game-screen' && this.gameStarted) {
            this.startTimer();
        }
        
        // إذا كانت شاشة النتائج، نعرضها
        if (screenId === 'results-screen') {
            this.displayResults();
        }
    }
    
    startGame() {
        const playerCount = parseInt(document.getElementById('player-count').value);
        const impostorCount = parseInt(document.getElementById('impostor-count').value);
        this.roundTime = parseInt(document.getElementById('round-duration').value);
        const category = document.getElementById('category').value;
        
        // إعادة تهيئة اللاعبين
        this.players = Array.from({length: playerCount}, (_, i) => ({
            id: i + 1,
            name: `لاعب ${i + 1}`,
            isImpostor: false,
            votedFor: null,
            votes: 0
        }));
        
        // اختيار الجواسيس عشوائياً
        this.impostors = [];
        const shuffledPlayers = [...this.players].sort(() => Math.random() - 0.5);
        
        for (let i = 0; i < impostorCount; i++) {
            shuffledPlayers[i].isImpostor = true;
            this.impostors.push(shuffledPlayers[i].id);
        }
        
        // اختيار كلمة عشوائية
        const wordData = this.wordManager.getRandomWord(category);
        this.currentWord = wordData.word;
        this.currentCategory = wordData.category;
        
        // إعادة تعيين المتغيرات
        this.currentPlayerIndex = 0;
        this.timeLeft = this.roundTime;
        this.votes = {};
        this.gameStarted = true;
        
        // تحديث عرض اللاعبين في شاشة اللعبة
        this.renderGamePlayers();
        
        // تحديث المؤقت
        document.getElementById('timer').textContent = this.timeLeft;
        document.getElementById('time-left').textContent = this.timeLeft;
        
        // تحديث موجز اللعبة
        document.getElementById('summary-word').textContent = this.currentWord;
        document.getElementById('summary-category').textContent = this.currentCategory;
        document.getElementById('summary-impostors').textContent = impostorCount;
        
        // الانتقال إلى شاشة اللعبة
        this.showScreen('game-screen');
        this.showCurrentPlayer();
    }
    
    renderGamePlayers() {
        const gamePlayersList = document.getElementById('game-players-list');
        gamePlayersList.innerHTML = '';
        
        this.players.forEach(player => {
            const playerElement = document.createElement('div');
            playerElement.className = `game-player ${player.id === this.players[this.currentPlayerIndex].id ? 'current' : ''}`;
            
            let status = 'unknown';
            let statusText = 'غير معروف';
            
            playerElement.innerHTML = `
                <div class="player-name">
                    <i class="fas fa-user"></i>
                    <span>${player.name}</span>
                </div>
                <div class="player-status ${status}">${statusText}</div>
            `;
            
            gamePlayersList.appendChild(playerElement);
        });
        
        document.getElementById('remaining-players').textContent = this.players.length;
    }
    
    showCurrentPlayer() {
        const currentPlayer = this.players[this.currentPlayerIndex];
        document.getElementById('current-player').textContent = currentPlayer.id;
        
        // تحديث عرض اللاعبين
        this.renderGamePlayers();
        
        // عرض الكلمة أو رسالة الجاسوس
        const wordDisplay = document.getElementById('word-display');
        const categoryDisplay = document.getElementById('category-display');
        const impostorWarning = document.getElementById('impostor-warning');
        
        if (currentPlayer.isImpostor) {
            wordDisplay.textContent = '???';
            categoryDisplay.textContent = '???';
            impostorWarning.style.display = 'block';
        } else {
            wordDisplay.textContent = this.currentWord;
            categoryDisplay.textContent = this.currentCategory;
            impostorWarning.style.display = 'none';
        }
    }
    
    nextPlayer() {
        this.currentPlayerIndex++;
        
        if (this.currentPlayerIndex >= this.players.length) {
            // انتهى دور جميع اللاعبين، الانتقال إلى التصويت
            this.showVotingScreen();
        } else {
            this.showCurrentPlayer();
        }
    }
    
    startTimer() {
        // إيقاف المؤقت السابق إذا كان يعمل
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        
        this.timeLeft = this.roundTime;
        document.getElementById('timer').textContent = this.timeLeft;
        document.getElementById('time-left').textContent = this.timeLeft;
        
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            document.getElementById('timer').textContent = this.timeLeft;
            document.getElementById('time-left').textContent = this.timeLeft;
            
            if (this.timeLeft <= 0) {
                clearInterval(this.timerInterval);
                // انتهى الوقت، الانتقال إلى التصويت
                this.showVotingScreen();
            }
        }, 1000);
    }
    
    showVotingScreen() {
        clearInterval(this.timerInterval);
        this.showScreen('voting-screen');
        this.renderVotingPlayers();
    }
    
    renderVotingPlayers() {
        const votingPlayers = document.getElementById('voting-players');
        votingPlayers.innerHTML = '';
        
        this.players.forEach(player => {
            const playerElement = document.createElement('div');
            playerElement.className = 'voting-player';
            playerElement.dataset.playerId = player.id;
            
            playerElement.innerHTML = `
                <i class="fas fa-user"></i>
                <h3>${player.name}</h3>
                <p>انقر للتصويت</p>
            `;
            
            playerElement.addEventListener('click', () => this.selectVote(player.id));
            votingPlayers.appendChild(playerElement);
        });
        
        // إعادة تعيين التصويت
        this.votes = {};
        document.getElementById('submit-vote').disabled = true;
        document.getElementById('vote-summary').style.display = 'none';
    }
    
    selectVote(playerId) {
        // إلغاء تحديد جميع اللاعبين
        document.querySelectorAll('.voting-player').forEach(el => {
            el.classList.remove('selected');
        });
        
        // تحديد اللاعب المختار
        const selectedPlayer = document.querySelector(`.voting-player[data-player-id="${playerId}"]`);
        selectedPlayer.classList.add('selected');
        
        // تمكين زر تأكيد التصويت
        document.getElementById('submit-vote').disabled = false;
        
        // تخزين التصويت الحالي للمستخدم (في تطبيق حقيقي، سيكون لكل لاعب تصويته)
        this.votes['currentUser'] = playerId;
    }
    
    submitVote() {
        // في هذه النسخة المبسطة، نعتبر أن المستخدم الحالي هو الوحيد الذي يصوت
        // في النسخة الكاملة، سيكون لكل لاعب فرصة للتصويت
        
        // تسجيل التصويت
        const selectedPlayerId = this.votes['currentUser'];
        const selectedPlayer = this.players.find(p => p.id === selectedPlayerId);
        
        if (selectedPlayer) {
            selectedPlayer.votes = (selectedPlayer.votes || 0) + 1;
        }
        
        // عرض ملخص التصويت
        this.showVoteSummary();
    }
    
    showVoteSummary() {
        const voteSummary = document.getElementById('vote-summary');
        const voteResults = document.createElement('div');
        voteResults.className = 'vote-results';
        
        voteResults.innerHTML = '<h3>نتائج التصويت:</h3>';
        
        this.players.forEach(player => {
            const voteItem = document.createElement('div');
            voteItem.className = 'vote-item';
            voteItem.innerHTML = `
                <span>${player.name}</span>
                <span>${player.votes || 0} صوت</span>
            `;
            voteResults.appendChild(voteItem);
        });
        
        voteSummary.innerHTML = '';
        voteSummary.appendChild(voteResults);
        voteSummary.style.display = 'block';
        
        // تمكين زر عرض النتائج
        document.getElementById('show-results').disabled = false;
    }
    
    showResults() {
        // تحديد اللاعب الحاصل على أعلى الأصوات
        let maxVotes = 0;
        let votedPlayer = null;
        
        this.players.forEach(player => {
            if (player.votes > maxVotes) {
                maxVotes = player.votes;
                votedPlayer = player;
            }
        });
        
        // إذا كان التعادل
        const tiedPlayers = this.players.filter(p => p.votes === maxVotes);
        if (tiedPlayers.length > 1) {
            // في حالة التعادل، نختار عشوائياً
            votedPlayer = tiedPlayers[Math.floor(Math.random() * tiedPlayers.length)];
        }
        
        // تحديد إذا كان الجاسوس قد اكتشف
        const impostorDiscovered = votedPlayer && votedPlayer.isImpostor;
        
        // الانتقال إلى شاشة النتائج
        this.showScreen('results-screen');
        
        // تخزين النتائج للعرض
        this.gameResult = {
            impostorDiscovered,
            votedPlayer,
            word: this.currentWord,
            category: this.currentCategory,
            impostors: this.impostors
        };
    }
    
    displayResults() {
        if (!this.gameResult) return;
        
        const resultIcon = document.getElementById('result-icon');
        const resultTitle = document.getElementById('result-title');
        const resultMessage = document.getElementById('result-message');
        const resultWord = document.getElementById('result-word');
        const resultCategory = document.getElementById('result-category');
        const resultImpostors = document.getElementById('result-impostors');
        const resultPlayersList = document.getElementById('result-players-list');
        
        // تحديث النتائج
        resultWord.textContent = this.gameResult.word;
        resultCategory.textContent = this.gameResult.category;
        
        // عرض أسماء الجواسيس
        const impostorNames = this.players
            .filter(p => p.isImpostor)
            .map(p => p.name)
            .join('، ');
        resultImpostors.textContent = impostorNames;
        
        // تحديث العنوان والرسالة حسب النتيجة
        if (this.gameResult.impostorDiscovered) {
            resultIcon.className = 'result-icon win';
            resultIcon.innerHTML = '<i class="fas fa-trophy"></i>';
            resultTitle.textContent = 'تم اكتشاف الجاسوس!';
            resultMessage.textContent = 'تهانينا! تمكن اللاعبون من اكتشاف الجاسوس. فوز اللاعبين العاديين!';
        } else {
            resultIcon.className = 'result-icon lose';
            resultIcon.innerHTML = '<i class="fas fa-user-secret"></i>';
            resultTitle.textContent = 'فوز الجاسوس!';
            resultMessage.textContent = 'أحسنت أيها الجاسوس! تمكنت من التخفي دون أن يكتشفك اللاعبون.';
        }
        
        // عرض قائمة اللاعبين والنتائج
        resultPlayersList.innerHTML = '';
        this.players.forEach(player => {
            const playerElement = document.createElement('div');
            playerElement.className = `result-player ${player.isImpostor ? 'impostor' : 'normal'}`;
            
            let role = player.isImpostor ? 'جاسوس' : 'لاعب عادي';
            let votesText = player.votes ? ` (${player.votes} صوت)` : '';
            
            playerElement.innerHTML = `
                <div>
                    <strong>${player.name}</strong>
                    <div class="player-role">${role}${votesText}</div>
                </div>
                <div>
                    ${player.id === this.gameResult.votedPlayer?.id ? '🔼 تم التصويت له' : ''}
                </div>
            `;
            
            resultPlayersList.appendChild(playerElement);
        });
    }
    
    playAgain() {
        // العودة إلى الشاشة الرئيسية
        this.showScreen('main-screen');
        
        // إعادة تعيين اللعبة
        this.gameStarted = false;
        this.currentPlayerIndex = 0;
        this.timeLeft = this.roundTime;
        this.votes = {};
        
        // إعادة تعيين المؤقت
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
}

// بدء تشغيل اللعبة عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    const game = new GameManager();
    window.gameManager = game; // لجعل الكائن متاحاً في وحدة التحكم للمطورين
});