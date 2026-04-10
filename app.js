const MAX_TEAM_COST = 15;

// Los datos de personajes están en characters.js para mantener app.js más limpio.

const state = {
  phase: localStorage.getItem('opPhase') || 'selection',
  selectedTeam: 'player1',
  selectedName: null,
  round: Number(localStorage.getItem('opRound') || '1'),
  activeTeams: {
    player1: [],
    player2: [],
  },
  message: '',
};

const selectionCard = document.getElementById('selectionCard');
const selectionSummaryCard = document.getElementById('selectionSummaryCard');
const battleControlCard = document.getElementById('battleControlCard');
const battleDetails = document.getElementById('battleDetails');
const selectionSummary = document.getElementById('selectionSummary');
const roundCounter = document.getElementById('roundCounter');
const battleMessage = document.getElementById('battleMessage');
const selectPlayer1Button = document.getElementById('selectPlayer1');
const selectPlayer2Button = document.getElementById('selectPlayer2');
const startGameButton = document.getElementById('startGameButton');
const advanceRoundButton = document.getElementById('advanceRoundButton');
const backToSelectionButton = document.getElementById('backToSelectionButton');
const characterSelect = document.getElementById('characterSelect');
const searchInput = document.getElementById('searchInput');
const addSelectedButton = document.getElementById('addSelectedButton');
const resetButton = document.getElementById('resetButton');
const characterDetails = document.getElementById('characterDetails');

function hydrateTeam(team) {
  return team.map((entry) => ({
    ...entry,
    abilities: entry.abilities.map((ability) => ({
      ...ability,
      remainingCooldown:
        ability.cooldown === '-' ? null :
        typeof ability.remainingCooldown === 'number' ? ability.remainingCooldown : 0,
    })),
  }));
}

function loadState() {
  const savedPlayer1 = JSON.parse(localStorage.getItem('opTeam1') || '[]');
  const savedPlayer2 = JSON.parse(localStorage.getItem('opTeam2') || '[]');
  state.activeTeams.player1 = hydrateTeam(savedPlayer1);
  state.activeTeams.player2 = hydrateTeam(savedPlayer2);
}

function saveState() {
  localStorage.setItem('opTeam1', JSON.stringify(state.activeTeams.player1));
  localStorage.setItem('opTeam2', JSON.stringify(state.activeTeams.player2));
  localStorage.setItem('opPhase', state.phase);
  localStorage.setItem('opRound', String(state.round));
}

function getSelectedNames() {
  return new Set([
    ...state.activeTeams.player1.map((entry) => entry.name),
    ...state.activeTeams.player2.map((entry) => entry.name),
  ]);
}

function getAvailableCharacters() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedNames = getSelectedNames();
  return characters.filter((character) =>
    !selectedNames.has(character.name) && character.name.toLowerCase().includes(query)
  );
}

function renderCharacterSelect() {
  characterSelect.innerHTML = '';
  const available = getAvailableCharacters();
  if (available.length === 0) {
    const option = document.createElement('option');
    option.disabled = true;
    option.textContent = 'No hay personajes disponibles para seleccionar';
    characterSelect.appendChild(option);
    state.selectedName = null;
    characterDetails.classList.add('hidden');
    return;
  }

  available.forEach((character) => {
    const option = document.createElement('option');
    option.value = character.name;
    option.textContent = `${character.name} — Vida ${character.life} / Mov ${character.movement} / Coste ${character.cost}`;
    characterSelect.appendChild(option);
  });

  if (!state.selectedName || !available.some((character) => character.name === state.selectedName)) {
    state.selectedName = available[0].name;
  }
  characterSelect.value = state.selectedName;
  displaySelectedCharacter();
}

function renderTeamStatus() {
  const player1Cost = teamCost('player1');
  const player2Cost = teamCost('player2');
  const player1Status = document.getElementById('player1Status');
  const player2Status = document.getElementById('player2Status');
  player1Status.textContent = `Equipo 1: ${player1Cost}/${MAX_TEAM_COST}`;
  player2Status.textContent = `Equipo 2: ${player2Cost}/${MAX_TEAM_COST}`;
  player1Status.classList.toggle('invalid', player1Cost > MAX_TEAM_COST);
  player2Status.classList.toggle('invalid', player2Cost > MAX_TEAM_COST);
}

function displaySelectedCharacter() {
  const character = characters.find((char) => char.name === state.selectedName);
  if (!character) {
    characterDetails.classList.add('hidden');
    return;
  }
  characterDetails.classList.remove('hidden');
  characterDetails.innerHTML = `
    <h3>${character.name}</h3>
    ${character.image ? `<img class="character-image" src="${character.image}" alt="${character.name}" />` : ''}
    <p><strong>Vida:</strong> ${character.life} · <strong>Movilidad:</strong> ${character.movement} · <strong>Coste:</strong> ${character.cost} · <strong>Ataque:</strong> ${character.attack}</p>
    <div class="abilities-grid">
      ${character.abilities
        .map(
          (ability) => `
        <div class="ability-card">
          <h3>${ability.title}</h3>
          <p class="badge">${ability.type} · CD ${ability.cooldown}</p>
          <p>${ability.description}</p>
        </div>`
        )
        .join('')}
    </div>
  `;
}

function teamCost(player) {
  return state.activeTeams[player].reduce((total, entry) => total + entry.cost, 0);
}

function createTeamEntry(source) {
  return {
    ...source,
    abilities: source.abilities.map((ability) => ({
      ...ability,
      remainingCooldown: ability.cooldown === '-' ? null : 0,
    })),
  };
}

function addSelectedToTeam() {
  if (!state.selectedName) return;
  const source = characters.find((char) => char.name === state.selectedName);
  if (!source) return;

  const targetTeam = state.activeTeams[state.selectedTeam];
  if (targetTeam.some((entry) => entry.name === source.name)) return;

  if (teamCost(state.selectedTeam) + source.cost > MAX_TEAM_COST) {
    alert(`El equipo ${state.selectedTeam === 'player1' ? '1' : '2'} no puede superar ${MAX_TEAM_COST} puntos de coste.`);
    return;
  }

  state.activeTeams[state.selectedTeam].push(createTeamEntry(source));
  saveState();
  renderAll();
}

function removeFromTeam(player, name) {
  state.activeTeams[player] = state.activeTeams[player].filter((entry) => entry.name !== name);
  saveState();
  renderAll();
}

function renderSelectionSummary() {
  selectionSummary.innerHTML = `
    <div class="team-block">
      <h3 class="team-title">Equipo 1</h3>
      ${renderTeamEntries('player1')}
    </div>
    <div class="team-block">
      <h3 class="team-title">Equipo 2</h3>
      ${renderTeamEntries('player2')}
    </div>
  `;
}

function renderTeamEntries(player) {
  const entries = state.activeTeams[player];
  if (entries.length === 0) {
    return '<p style="color: var(--text-muted);">No hay personajes seleccionados.</p>';
  }
  return entries
    .map(
      (entry) => `
      <div class="combat-card">
        <div class="character-row">
          ${entry.image ? `<img class="character-image" src="${entry.image}" alt="${entry.name}" />` : ''}
          <div class="details-block">
            <h3>${entry.name}</h3>
            <p><strong>Vida:</strong> ${entry.life} · <strong>Mov:</strong> ${entry.movement} · <strong>Coste:</strong> ${entry.cost} · <strong>Ataque:</strong> ${entry.attack}</p>
            <button type="button" data-remove-team="${player}|${entry.name}" class="delete-button">Quitar</button>
          </div>
        </div>
        <div class="abilities-grid">
          ${entry.abilities
            .map(
              (ability) => `
            <div class="ability-card">
              <h3>${ability.title}</h3>
              <p class="badge">${ability.type} · CD ${ability.cooldown}</p>
              <p>${ability.description}</p>
            </div>`
            )
            .join('')}
        </div>
      </div>`
    )
    .join('');
}

function renderBattleBoard() {
  const team1 = renderBattleTeam('player1', 'Equipo 1');
  const team2 = renderBattleTeam('player2', 'Equipo 2');
  battleDetails.innerHTML = `${team1}${team2}`;
}

function renderBattleTeam(player, label) {
  if (state.activeTeams[player].length === 0) {
    return `
      <div class="combat-card">
        <h3 class="team-title">${label}</h3>
        <p style="color: var(--text-muted);">No hay personajes en este equipo.</p>
      </div>`;
  }

  return `
    <div class="combat-card">
      <h3 class="team-title">${label}</h3>
      ${state.activeTeams[player]
        .map(
          (entry) => `
        <div class="combat-card">
          <div class="character-row">
            ${entry.image ? `<img class="character-image" src="${entry.image}" alt="${entry.name}" />` : ''}
            <div class="details-block">
              <h3>${entry.name}</h3>
              <p><strong>Vida:</strong> ${entry.life} · <strong>Mov:</strong> ${entry.movement} · <strong>Coste:</strong> ${entry.cost} · <strong>Ataque:</strong> ${entry.attack}</p>
            </div>
          </div>
          <div class="abilities-grid">
            ${entry.abilities
              .map(
                (ability, index) => `
              <div class="ability-action">
                <div>
                  <strong>${ability.title}</strong> <span class="badge">${ability.type}</span>
                  <p>${ability.description}</p>
                </div>
                <button type="button" data-player="${player}" data-character="${entry.name}" data-ability-index="${index}" ${ability.remainingCooldown !== 0 || ability.cooldown === '-' ? 'disabled' : ''}>
                  ${ability.cooldown === '-' ? 'Pasiva' : ability.remainingCooldown === 0 ? 'Activar' : `CD ${ability.remainingCooldown}`}
                </button>
              </div>`
              )
              .join('')}
          </div>
        </div>`
        )
        .join('')}
    </div>`;
}

function updatePhase() {
  const selectionActive = state.phase === 'selection';
  selectionCard.classList.toggle('hidden', !selectionActive);
  selectionSummaryCard.classList.toggle('hidden', !selectionActive);
  battleControlCard.classList.toggle('hidden', selectionActive);
  document.getElementById('battleTitle').textContent = state.phase === 'battle' ? 'Partida activa' : 'Previsualizar selección';
  roundCounter.textContent = String(state.round);
  battleMessage.textContent = state.message;
  startGameButton.disabled = !canStartGame();
}

function canStartGame() {
  const team1 = state.activeTeams.player1.length > 0;
  const team2 = state.activeTeams.player2.length > 0;
  const validCost = teamCost('player1') <= MAX_TEAM_COST && teamCost('player2') <= MAX_TEAM_COST;
  return team1 && team2 && validCost;
}

function renderAll() {
  renderTeamStatus();
  renderSelectionSummary();
  renderCharacterSelect();
  if (state.phase === 'battle') {
    renderBattleBoard();
  }
  updatePhase();
}

function startGame() {
  if (!canStartGame()) {
    alert('Debes tener dos equipos válidos con coste máximo 15 y al menos un personaje en cada equipo.');
    return;
  }
  state.phase = 'battle';
  state.message = 'La partida ha comenzado. Activa habilidades y avanza rondas para gestionar cooldowns.';
  saveState();
  renderAll();
}

function backToSelection() {
  state.phase = 'selection';
  state.message = '';
  saveState();
  renderAll();
}

function activateAbility(player, characterName, abilityIndex) {
  const team = state.activeTeams[player];
  const entry = team.find((item) => item.name === characterName);
  if (!entry) return;
  const ability = entry.abilities[abilityIndex];
  if (!ability || ability.remainingCooldown !== 0 || ability.cooldown === '-') return;
  ability.remainingCooldown = Number(ability.cooldown) || 0;
  state.message = `Habilidad activada: ${entry.name} - ${ability.title}.`;
  saveState();
  renderAll();
}

function advanceRound() {
  state.round += 1;
  Object.values(state.activeTeams).forEach((team) => {
    team.forEach((entry) => {
      entry.abilities.forEach((ability) => {
        if (typeof ability.remainingCooldown === 'number' && ability.remainingCooldown > 0) {
          ability.remainingCooldown -= 1;
        }
      });
    });
  });
  state.message = `Ronda ${state.round} iniciada. Los cooldowns han avanzado.`;
  saveState();
  renderAll();
}

selectPlayer1Button.addEventListener('click', () => {
  state.selectedTeam = 'player1';
  selectPlayer1Button.classList.add('active');
  selectPlayer2Button.classList.remove('active');
});

selectPlayer2Button.addEventListener('click', () => {
  state.selectedTeam = 'player2';
  selectPlayer2Button.classList.add('active');
  selectPlayer1Button.classList.remove('active');
});

addSelectedButton.addEventListener('click', addSelectedToTeam);
startGameButton.addEventListener('click', startGame);
advanceRoundButton.addEventListener('click', advanceRound);
backToSelectionButton.addEventListener('click', backToSelection);

searchInput.addEventListener('input', renderCharacterSelect);

characterSelect.addEventListener('change', (event) => {
  state.selectedName = event.target.value;
  displaySelectedCharacter();
});

selectionSummary.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-remove-team]');
  if (!button) return;
  const [player, name] = button.dataset.removeTeam.split('|');
  removeFromTeam(player, name);
});

battleDetails.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-ability-index]');
  if (!button) return;
  activateAbility(button.dataset.player, button.dataset.character, Number(button.dataset.abilityIndex));
});

resetButton.addEventListener('click', () => {
  if (!confirm('¿Deseas resetear la partida y borrar equipos?')) return;
  state.phase = 'selection';
  state.round = 1;
  state.message = '';
  state.activeTeams.player1 = [];
  state.activeTeams.player2 = [];
  saveState();
  renderAll();
});

loadState();
renderAll();
