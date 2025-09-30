document.addEventListener('DOMContentLoaded', () => {
    // --- DOM 元素 ---
    const addPlayerBtn = document.getElementById('add-player-btn');
    const playersWrapper = document.getElementById('players-wrapper');
    const saveGameBtn = document.getElementById('save-game-btn');
    const statsButtons = document.querySelector('.stats-buttons');
    const statsOutput = document.getElementById('stats-output');
    const gameDateInput = document.getElementById('game-date');
    const exportCsvBtn = document.getElementById('export-csv-btn');
    const loadHistoryBtn = document.getElementById('load-history-btn');
    const gameHistoryList = document.getElementById('game-history-list');
    
    const monthSelector = document.getElementById('month-selector');
    const viewMonthStatsBtn = document.getElementById('view-month-stats-btn');

    const editModal = document.getElementById('edit-modal');
    const editGameDate = document.getElementById('edit-game-date');
    const editPlayersWrapper = document.getElementById('edit-players-wrapper');
    const saveEditBtn = document.getElementById('save-edit-btn');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    
    // --- 初始化 ---
    gameDateInput.valueAsDate = new Date();
    addPlayer(playersWrapper, 1);
    addPlayer(playersWrapper, 2);
    playersWrapper.querySelector('input[name="winner-radio"]').checked = true;
    handleWinnerSelection(playersWrapper);

    // --- 事件監聽器 ---
    addPlayerBtn.addEventListener('click', () => {
        const count = playersWrapper.children.length + 1;
        addPlayer(playersWrapper, count);
    });
    saveGameBtn.addEventListener('click', saveGame);
    playersWrapper.addEventListener('change', () => handleWinnerSelection(playersWrapper));
    statsButtons.addEventListener('click', handleStatsRequest);
    exportCsvBtn.addEventListener('click', exportDataToCSV);
    loadHistoryBtn.addEventListener('click', renderGameHistory);
    viewMonthStatsBtn.addEventListener('click', viewSelectedMonthStats);
    
    cancelEditBtn.addEventListener('click', () => editModal.classList.add('hidden'));
    saveEditBtn.addEventListener('click', saveEditedGame);
    editPlayersWrapper.addEventListener('change', () => handleWinnerSelection(editPlayersWrapper));


    // --- 函式庫 ---

    function getGames() {
        return JSON.parse(localStorage.getItem('rummikubGames')) || [];
    }

    function saveGames(games) {
        localStorage.setItem('rummikubGames', JSON.stringify(games));
    }

    function addPlayer(wrapper, playerCount) {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-input';
        playerDiv.innerHTML = `
            <label>
                <input type="radio" name="winner-radio" value="${playerCount}">
                勝利者
            </label>
            <input type="text" placeholder="玩家 ${playerCount} 姓名" class="player-name" required>
            <input type="number" placeholder="輸入正數分數" class="player-score" required>
            <button type="button" class="remove-player-btn">移除</button>
        `;
        wrapper.appendChild(playerDiv);

        playerDiv.querySelector('.remove-player-btn').addEventListener('click', () => {
            const wasChecked = playerDiv.querySelector('input[name="winner-radio"]').checked;
            playerDiv.remove();
            if (wasChecked && wrapper.children.length > 0) {
                wrapper.querySelector('input[name="winner-radio"]').checked = true;
            }
            handleWinnerSelection(wrapper);
        });
    }

    function handleWinnerSelection(wrapper) {
        let totalLoserScore = 0;
        let winnerScoreInput = null;

        wrapper.querySelectorAll('.player-input').forEach(div => {
            const radio = div.querySelector('input[name="winner-radio"]');
            const scoreInput = div.querySelector('.player-score');
            
            if (radio.checked) {
                scoreInput.disabled = true;
                winnerScoreInput = scoreInput;
            } else {
                scoreInput.disabled = false;
                scoreInput.placeholder = "輸入正數分數";
                totalLoserScore += Math.abs(parseInt(scoreInput.value, 10) || 0);
            }
        });
        
        if (winnerScoreInput) {
            winnerScoreInput.value = totalLoserScore > 0 ? totalLoserScore : '';
            winnerScoreInput.placeholder = totalLoserScore > 0 ? '' : "自動計算總分";
        }
    }

    function saveGame() {
        const gameData = parsePlayerData(playersWrapper, gameDateInput.value);
        if (!gameData) return;
        const games = getGames();
        games.push(gameData);
        saveGames(games);
        alert('遊戲結果已成功儲存！');
        playersWrapper.querySelectorAll('.player-score:not(:disabled)').forEach(input => input.value = '');
        handleWinnerSelection(playersWrapper);
    }
    
    function parsePlayerData(wrapper, dateValue) {
        const playerInputs = wrapper.querySelectorAll('.player-input');
        if (playerInputs.length < 2) {
            alert('至少需要兩位玩家。');
            return null;
        }
        let winnerData = null, losersData = [], totalLoserScore = 0, isValid = true;
        
        playerInputs.forEach(inputDiv => {
            const name = inputDiv.querySelector('.player-name').value.trim();
            const scoreInput = inputDiv.querySelector('.player-score');
            const isWinner = inputDiv.querySelector('input[name="winner-radio"]').checked;

            if (!name) isValid = false;

            if (isWinner) {
                winnerData = { name };
            } else {
                if (scoreInput.value === '') isValid = false;
                const score = -Math.abs(parseInt(scoreInput.value, 10) || 0);
                totalLoserScore += score;
                losersData.push({ name, score });
            }
        });

        if (!isValid) {
            alert('請確保所有玩家都有姓名，且所有敗者都已輸入分數。');
            return null;
        }
        winnerData.score = Math.abs(totalLoserScore);
        const allPlayers = [winnerData, ...losersData];
        return {
            id: Date.now(),
            date: new Date(dateValue).toISOString(),
            players: allPlayers,
            winner: winnerData.name
        };
    }
    
    function renderGameHistory() {
        gameHistoryList.innerHTML = '';
        const games = getGames().sort((a, b) => b.id - a.id);
        if (games.length === 0) {
            gameHistoryList.innerHTML = '<p>沒有任何歷史記錄。</p>';
            return;
        }
        games.forEach(game => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'history-item';
            const gameDate = new Date(game.date).toLocaleDateString();
            let playersSummary = game.players.map(p => `${p.name}: ${p.score}`).join(', ');
            itemDiv.innerHTML = `<div class="history-info"><strong>${gameDate}</strong> - 勝利者: ${game.winner} <br><small>${playersSummary}</small></div><div class="history-actions"><button class="edit-btn" data-game-id="${game.id}">編輯</button><button class="delete-btn" data-game-id="${game.id}">刪除</button></div>`;
            gameHistoryList.appendChild(itemDiv);
        });
        gameHistoryList.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', (e) => openEditModal(e.target.dataset.gameId)));
        gameHistoryList.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', (e) => deleteGame(e.target.dataset.gameId)));
    }

    function deleteGame(gameId) {
        if (!confirm('確定要刪除這場遊戲記錄嗎？此操作無法復原。')) return;
        saveGames(getGames().filter(game => game.id !== parseInt(gameId)));
        renderGameHistory();
    }

    function openEditModal(gameId) {
        const gameToEdit = getGames().find(g => g.id === parseInt(gameId));
        if (!gameToEdit) return;
        editModal.dataset.editingId = gameId;
        editGameDate.value = gameToEdit.date.split('T')[0];
        editPlayersWrapper.innerHTML = '';
        gameToEdit.players.forEach((player, index) => {
            addPlayer(editPlayersWrapper, index + 1);
            const playerDiv = editPlayersWrapper.lastChild;
            playerDiv.querySelector('.player-name').value = player.name;
            const radio = playerDiv.querySelector('input[name="winner-radio"]');
            if (player.name === gameToEdit.winner) radio.checked = true;
            if (!radio.checked) playerDiv.querySelector('.player-score').value = Math.abs(player.score);
        });
        handleWinnerSelection(editPlayersWrapper);
        editModal.classList.remove('hidden');
    }

    function saveEditedGame() {
        const gameId = parseInt(editModal.dataset.editingId);
        const updatedGameData = parsePlayerData(editPlayersWrapper, editGameDate.value);
        if (!updatedGameData) return;
        updatedGameData.id = gameId;
        let games = getGames();
        const gameIndex = games.findIndex(g => g.id === gameId);
        if (gameIndex > -1) {
            games[gameIndex] = updatedGameData;
            saveGames(games);
            alert('變更已儲存！');
            editModal.classList.add('hidden');
            renderGameHistory();
        } else {
            alert('錯誤：找不到要更新的遊戲記錄。');
        }
    }
    
    function handleStatsRequest(event) {
        if (event.target.tagName !== 'BUTTON') return;
        const period = event.target.dataset.period;
        const games = getGames();
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        let filteredGames;
        if (period === 'today') filteredGames = games.filter(game => new Date(game.date) >= today);
        else if (period === 'month') filteredGames = games.filter(game => new Date(game.date) >= startOfMonth);
        else filteredGames = games;
        displayStats(filteredGames);
    }
    
    function viewSelectedMonthStats() {
        const monthValue = monthSelector.value;
        if (!monthValue) return alert('請先選擇一個月份！');
        const [year, month] = monthValue.split('-').map(Number);
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 1);
        const filteredGames = getGames().filter(game => {
            const gameDate = new Date(game.date);
            return gameDate >= startDate && gameDate < endDate;
        });
        displayStats(filteredGames);
    }

    // <<<<<<< 全面更新的 displayStats 函式 >>>>>>>>>
    function displayStats(games) {
        if (games.length === 0) {
            statsOutput.innerHTML = '<p>在此期間沒有遊戲記錄。</p>';
            return;
        }

        const playerStats = {};
        games.forEach(game => {
            game.players.forEach(player => {
                if (!playerStats[player.name]) {
                    playerStats[player.name] = { totalScore: 0, wins: 0 };
                }
                playerStats[player.name].totalScore += player.score;
                if (player.name === game.winner) {
                    playerStats[player.name].wins += 1;
                }
            });
        });

        // 找出最高的「總分數」和「勝場數」
        let maxScore = -Infinity;
        let maxWins = -Infinity;
        Object.values(playerStats).forEach(stats => {
            if (stats.totalScore > maxScore) maxScore = stats.totalScore;
            if (stats.wins > maxWins) maxWins = stats.wins;
        });

        // 排序：依然以總分數為主要排序依據
        const sortedStats = Object.entries(playerStats).sort(([, a], [, b]) => b.totalScore - a.totalScore);

        // 產生表格 HTML
        let tableHTML = `<table><thead><tr><th>玩家姓名</th><th>總分數</th><th>勝場數</th></tr></thead><tbody>`;
        
        sortedStats.forEach(([name, stats]) => {
            // 檢查是否為點數王或勝場王，並加上皇冠圖示
            const scoreDisplay = (stats.totalScore === maxScore && maxScore > 0) 
                ? `${stats.totalScore} 👑` 
                : stats.totalScore;
            
            const winsDisplay = (stats.wins === maxWins && maxWins > 0) 
                ? `${stats.wins} 👑` 
                : stats.wins;

            tableHTML += `<tr><td>${name}</td><td>${scoreDisplay}</td><td>${winsDisplay}</td></tr>`;
        });
        
        tableHTML += '</tbody></table>';
        statsOutput.innerHTML = tableHTML;
    }

    function exportDataToCSV() {
        const games = getGames();
        if (games.length === 0) return alert('沒有任何數據可供匯出。');
        let csvContent = "GameID,Date,PlayerName,Score,IsWinner\n";
        games.forEach(game => {
            const gameDate = game.date.split('T')[0];
            game.players.forEach(player => {
                const isWinner = player.name === game.winner ? 'Yes' : 'No';
                const playerName = `"${player.name.replace(/"/g, '""')}"`;
                csvContent += `${game.id},${gameDate},${playerName},${player.score},${isWinner}\n`;
            });
        });
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "rummikub_scores.csv";
        link.click();
        URL.revokeObjectURL(link.href);
    }
});