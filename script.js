let tables = [];
let currentBlock = 'all';

async function init() {
    await loadFromDatabase();
    renderBlockTabs();
    renderTable();
    renderSearchResults(tables);
}

async function loadFromDatabase() {
    try {
        const response = await fetch('/api/tables');
        if (response.ok) {
            tables = await response.json();
        } else {
            console.error('Failed to load tables');
            tables = [
                { id: 'A1', block: 'A', number: 1, wilaya: 'Oran', members: ['Ahmed Benali', 'Sara Meziani'], checkedIn: false },
                { id: 'A2', block: 'A', number: 2, wilaya: 'Algiers', members: ['Karim Hamdi', 'Amina Talbi'], checkedIn: true },
            ];
        }
    } catch (error) {
        console.error('Database error:', error);
        tables = [
            { id: 'A1', block: 'A', number: 1, wilaya: 'Oran', members: ['Ahmed Benali', 'Sara Meziani'], checkedIn: false },
        ];
    }
}

async function saveTableToDatabase(table) {
    try {
        const response = await fetch('/api/tables', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(table)
        });
        return response.ok;
    } catch (error) {
        console.error('Save error:', error);
        return false;
    }
}

async function updateTableInDatabase(table) {
    try {
        const response = await fetch('/api/tables', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(table)
        });
        return response.ok;
    } catch (error) {
        console.error('Update error:', error);
        return false;
    }
}

async function deleteTableFromDatabase(id) {
    try {
        const response = await fetch(`/api/tables?id=${id}`, {
            method: 'DELETE'
        });
        return response.ok;
    } catch (error) {
        console.error('Delete error:', error);
        return false;
    }
}

function switchView(viewName) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');

    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(viewName).classList.add('active');
}

function renderBlockTabs() {
    const blocks = ['all', ...new Set(tables.map(t => t.block))];
    const tabsContainer = document.getElementById('blockTabs');
    
    tabsContainer.innerHTML = blocks.map(block => `
        <button class="block-tab ${block === currentBlock ? 'active' : ''}" 
                onclick="filterByBlock('${block}')">
            ${block === 'all' ? 'All Tables' : 'Block ' + block}
        </button>
    `).join('');
}

function filterByBlock(block) {
    currentBlock = block;
    renderBlockTabs();
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('tableBody');
    const filtered = currentBlock === 'all' 
        ? tables 
        : tables.filter(t => t.block === currentBlock);
    
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: #9ca3af;">No tables found</td></tr>';
        return;
    }

    tbody.innerHTML = filtered.map(table => `
        <tr>
            <td data-label="ID">
                <strong>${table.id}</strong>
            </td>
            <td data-label="Wilaya">${table.wilaya || '—'}</td>
            <td data-label="Team Members">
                <div class="member-list">
                    ${table.members.map(m => `
                        <div class="member-item">
                            <span class="member-icon"></span>
                            <span>${m}</span>
                        </div>
                    `).join('')}
                </div>
            </td>
            <td data-label="Status">
                <button class="status-badge ${table.checkedIn ? 'status-yes' : 'status-no'}" 
                        onclick="toggleCheckIn('${table.id}')">
                    ${table.checkedIn ? '✓ Checked In' : '○ Not Yet'}
                </button>
            </td>
            <td data-label="Edit">
                <button class="btn btn-icon" onclick="openEditModal('${table.id}')">
                     Edit
                </button>
            </td>
        </tr>
    `).join('');
}

async function toggleCheckIn(tableId) {
    const table = tables.find(t => t.id === tableId);
    if (table) {
        table.checkedIn = !table.checkedIn;
        
        const success = await updateTableInDatabase(table);
        if (success) {
            renderTable();
            renderSearchResults(tables);
        } else {
            alert('❌ Failed to update status. Please try again.');
            table.checkedIn = !table.checkedIn; 
        }
    }
}

function handleSearch() {
    const query = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (!query) {
        renderSearchResults(tables);
        return;
    }

    const results = tables.filter(table => 
        table.id.toLowerCase().includes(query) ||
        (table.wilaya && table.wilaya.toLowerCase().includes(query)) ||
        table.members.some(m => m.toLowerCase().includes(query))
    );

    renderSearchResults(results);
}

function renderSearchResults(results) {
    const tbody = document.getElementById('searchBody');
    
    if (results.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: #9ca3af;">No results found</td></tr>';
        return;
    }

    tbody.innerHTML = results.map(table => `
        <tr>
            <td data-label="ID"><strong>${table.id}</strong></td>
            <td data-label="Wilaya">${table.wilaya || '—'}</td>
            <td data-label="Team Members">
                <div class="member-list">
                    ${table.members.map(m => `
                        <div class="member-item">
                            <span class="member-icon"></span>
                            <span>${m}</span>
                        </div>
                    `).join('')}
                </div>
            </td>
            <td data-label="Status">
                <button class="status-badge ${table.checkedIn ? 'status-yes' : 'status-no'}" 
                        onclick="toggleCheckIn('${table.id}')">
                    ${table.checkedIn ? '✓ Checked In' : '○ Not Yet'}
                </button>
            </td>
            <td data-label="Edit">
                <button class="btn btn-icon" onclick="openEditModal('${table.id}')">
                     Edit
                </button>
            </td>
        </tr>
    `).join('');
}

async function addTable(event) {
    event.preventDefault();
    
    const block = document.getElementById('addBlock').value;
    const number = document.getElementById('addNumber').value;
    const wilaya = document.getElementById('addWilaya').value.trim();
    const membersInput = document.getElementById('addMembers').value.trim();
    
    const id = block + number;
    
    if (tables.find(t => t.id === id)) {
        alert('❌ Table ID already exists! Please use a different block or number.');
        return;
    }
    
    const members = membersInput 
        ? membersInput.split(',').map(m => m.trim()).filter(m => m)
        : [];
    
    const newTable = {
        id,
        block,
        number: parseInt(number),
        wilaya: wilaya || '',
        members,
        checkedIn: false
    };
    
    const success = await saveTableToDatabase(newTable);
    
    if (success) {
        tables.push(newTable);
        renderBlockTabs();
        renderTable();
        renderSearchResults(tables);
        document.getElementById('addForm').reset();
    } else {
        alert('❌ Failed to create table. Please try again.');
    }
}

async function deleteTable(event) {
    event.preventDefault();
    
    const id = document.getElementById('deleteId').value.trim().toUpperCase();
    const index = tables.findIndex(t => t.id === id);
    
    if (index === -1) {
        alert('❌ Table not found!');
        return;
    }
    
    if (!confirm(`Are you sure you want to delete table ${id}? This cannot be undone.`)) {
        return;
    }
    
    const success = await deleteTableFromDatabase(id);
    
    if (success) {
        tables.splice(index, 1);
        renderBlockTabs();
        renderTable();
        renderSearchResults(tables);
        document.getElementById('deleteForm').reset();
    } else {
        alert('❌ Failed to delete table. Please try again.');
    }
}

function openEditModal(tableId) {
    const table = tables.find(t => t.id === tableId);
    if (!table) return;
    
    document.getElementById('editTableId').value = table.id;
    document.getElementById('editWilaya').value = table.wilaya;
    document.getElementById('editMembers').value = table.members.join('\n');
    
    document.getElementById('editModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('editModal').style.display = 'none';
}

async function saveEdit() {
    const id = document.getElementById('editTableId').value;
    const table = tables.find(t => t.id === id);
    
    if (!table) return;
    
    table.wilaya = document.getElementById('editWilaya').value.trim();
    
    const membersText = document.getElementById('editMembers').value.trim();
    table.members = membersText
        .split('\n')
        .map(m => m.trim())
        .filter(m => m);
    
    const success = await updateTableInDatabase(table);
    
    if (success) {
        renderTable();
        renderSearchResults(tables);
        closeModal();
    } else {
        alert('❌ Failed to save changes. Please try again.');
    }
}

window.onclick = function(event) {
    const modal = document.getElementById('editModal');
    if (event.target === modal) {
        closeModal();
    }
}

document.addEventListener('DOMContentLoaded', init);