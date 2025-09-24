let editingId = null;

const stageToFileMap = {
    'preparation': 'index.html',
    'video-call': 'video-call.html',
    'packing': 'packing.html',
    'dispatch': 'dispatch.html',
    'new-order': 'new-order.html'
};

document.addEventListener('DOMContentLoaded', loadPageContent);

function loadPageContent() {
    const pageId = document.body.id;
    
    const navLink = document.querySelector(`.tracking-nav a[href="${stageToFileMap[pageId]}"]`);
    if (navLink) {
        navLink.classList.add('active');
    }
    
    if (pageId !== 'new-order') {
        renderOrders(pageId);
    }
}

function addOrder() {
    const customerName = document.getElementById('customerName').value;
    const cpuDetails = document.getElementById('cpuDetails').value;
    const contactNumber = document.getElementById('contactNumber').value;
    const extraThing = document.getElementById('extraThing').value;

    if (!customerName || !cpuDetails || !contactNumber || !extraThing) {
        alert('Please fill in all fields.');
        return;
    }
    
    const phonePattern = /^\d{10}$/;
    if (!phonePattern.test(contactNumber)) {
        alert('Please enter a valid 10-digit contact number.');
        return;
    }

    const order = {
        id: Date.now(),
        customer: customerName,
        cpu: cpuDetails,
        contact: contactNumber,
        extraThing: extraThing,
        stage: 'preparation',
        timestamp: new Date().toLocaleString(),
        history: [],
        transportName: '',
        transportCopy: '',
        isConfirmed: false,
        staffName: '',
        packingStaffName: ''
    };

    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    orders.push(order);
    localStorage.setItem('orders', JSON.stringify(orders));

    document.getElementById('customerName').value = '';
    document.getElementById('cpuDetails').value = '';
    document.getElementById('contactNumber').value = '';
    document.getElementById('extraThing').value = '';
    
    window.location.href = stageToFileMap['preparation'];
}

function moveOrder(id, newStage) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order) {
        if (order.stage === 'video-call') {
            const transportInput = document.getElementById(`transportName-${id}`);
            if (!transportInput.value.trim()) {
                alert('Please add a transport name before moving to the next stage.');
                return;
            }
            order.transportName = transportInput.value.trim();
        }

        order.history.push(order.stage);
        order.stage = newStage;
        localStorage.setItem('orders', JSON.stringify(orders));
        
        window.location.href = stageToFileMap[newStage];
    }
}

function saveDispatchDetails(id) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order) {
        const transportCopyInput = document.getElementById(`transportCopy-${id}`);
        order.transportCopy = transportCopyInput.value.trim();

        if (order.transportCopy) {
            order.isConfirmed = true;
        } else {
            alert('Please enter a LLR Number before saving.');
            return;
        }

        localStorage.setItem('orders', JSON.stringify(orders));
        alert('Dispatch details saved!');
        renderOrders('dispatch');
    }
}
    
function undoMove(id) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order && order.history.length > 0) {
        const previousStage = order.history.pop();
        order.stage = previousStage;
        order.isConfirmed = false;
        localStorage.setItem('orders', JSON.stringify(orders));
        
        window.location.href = stageToFileMap[previousStage]; 
    }
}

function editOrder(id) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order) {
        if(order.stage === 'dispatch'){
            order.isConfirmed = false;
            localStorage.setItem('orders', JSON.stringify(orders));
            renderOrders('dispatch');
        } else {
            document.getElementById('customerName').value = order.customer;
            document.getElementById('cpuDetails').value = order.cpu;
            document.getElementById('contactNumber').value = order.contact;
            document.getElementById('extraThing').value = order.extraThing;
            document.getElementById('addOrderBtn').style.display = 'none';
            document.getElementById('updateOrderBtn').style.display = 'inline-block';
            editingId = id;
        }
    }
}

function updateOrder() {
    if (editingId) {
        let orders = JSON.parse(localStorage.getItem('orders')) || [];
        const order = orders.find(o => o.id === editingId);
        if (order) {
            const phonePattern = /^\d{10}$/;
            const newContactNumber = document.getElementById('contactNumber').value;
            if (!phonePattern.test(newContactNumber)) {
                alert('Please enter a valid 10-digit contact number.');
                return;
            }
            
            order.customer = document.getElementById('customerName').value;
            order.cpu = document.getElementById('cpuDetails').value;
            order.contact = newContactNumber;
            order.extraThing = document.getElementById('extraThing').value;
            localStorage.setItem('orders', JSON.stringify(orders));
            
            document.getElementById('customerName').value = '';
            document.getElementById('cpuDetails').value = '';
            document.getElementById('contactNumber').value = '';
            document.getElementById('extraThing').value = '';
            document.getElementById('addOrderBtn').style.display = 'inline-block';
            document.getElementById('updateOrderBtn').style.display = 'none';
            editingId = null;
            renderOrders(order.stage);
        }
    }
}
    
function deleteOrder(id) {
    if (confirm("Are you sure you want to delete this order?")) {
        let orders = JSON.parse(localStorage.getItem('orders')) || [];
        const updatedOrders = orders.filter(order => order.id !== id);
        localStorage.setItem('orders', JSON.stringify(updatedOrders));
        renderOrders(updatedOrders.length > 0 ? updatedOrders[0].stage : null);
    }
}

function renderOrders(pageId) {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const contentDiv = document.getElementById('stage-content');
    contentDiv.innerHTML = '';
    
    let stageOrders = orders.filter(order => order.stage === pageId);
    
    // Correct sorting logic: Unconfirmed orders (false) first, Confirmed orders (true) last.
    if (pageId === 'dispatch') {
        stageOrders.sort((a, b) => {
            if (a.isConfirmed && !b.isConfirmed) return 1;
            if (!a.isConfirmed && b.isConfirmed) return -1;
            return 0;
        });
    }
    
    if (stageOrders.length === 0) {
        contentDiv.innerHTML = '<p style="text-align: center; color: #6c757d;">No orders in this stage.</p>';
        return;
    }
    
    stageOrders.forEach(order => {
        const card = createOrderCard(order);
        contentDiv.appendChild(card);
    });
}

function createOrderCard(order) {
    const card = document.createElement('div');
    card.className = 'order-card';
    
    if (order.isConfirmed) {
        card.classList.add('dispatched-done');
    }
    if (order.staffName) {
        card.classList.add('order-taken');
    }
    if (order.packingStaffName) {
        card.classList.add('packing-done');
    }

    let extraThingDisplay = '';
    if (order.extraThing) {
        extraThingDisplay = `<p><strong>EXTRA THING:</strong> ${order.extraThing}</p>`;
    }
    let transportNameDisplay = '';
    if (order.transportName) {
        transportNameDisplay = `<p><strong>Transport Name:</strong> ${order.transportName}</p>`;
    }
    let transportCopyDisplay = '';
    if (order.transportCopy) {
        transportCopyDisplay = `<p><strong>LLR Number:</strong> ${order.transportCopy}</p>`;
    }
    let staffDisplay = '';
    if (order.staffName) {
        staffDisplay = `<p><strong>Taken by:</strong> ${order.staffName}</p>`;
    }
    let packingStaffDisplay = '';
    if (order.packingStaffName) {
        packingStaffDisplay = `<p><strong>Packed by:</strong> ${order.packingStaffName}</p>`;
    }
    
    card.innerHTML = `
        <p><strong>Order ID:</strong> ${order.id}</p>
        <p><strong>Customer:</strong> ${order.customer}</p>
        <p><strong>CPU:</strong> ${order.cpu}</p>
        <p><strong>Contact:</strong> ${order.contact}</p>
        ${extraThingDisplay}
        ${staffDisplay}
        ${packingStaffDisplay}
        ${transportNameDisplay}
        ${transportCopyDisplay}
        <p><strong>Added:</strong> ${order.timestamp}</p>
    `;
    
    // Buttons for different stages
    if (order.stage === 'preparation') {
        const videoCallBtn = document.createElement('button');
        videoCallBtn.className = 'vid-call-btn';
        videoCallBtn.innerText = 'Start Video Call';
        videoCallBtn.onclick = () => moveOrder(order.id, 'video-call');
        videoCallBtn.disabled = !order.staffName;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerText = 'Delete';
        deleteBtn.onclick = () => deleteOrder(order.id);
        
        const takeOrderBtn = document.createElement('button');
        takeOrderBtn.className = 'take-order-btn';
        takeOrderBtn.innerText = 'Take Order';
        takeOrderBtn.onclick = () => {
            const staffList = document.getElementById(`staff-list-${order.id}`);
            staffList.style.display = staffList.style.display === 'block' ? 'none' : 'block';
        };

        const undoBtn = document.createElement('button');
        undoBtn.className = 'undo-btn';
        undoBtn.innerText = 'Undo';
        undoBtn.onclick = () => undoMove(order.id);

        card.appendChild(takeOrderBtn);
        card.appendChild(videoCallBtn);
        card.appendChild(deleteBtn);
        if (order.history && order.history.length > 0) {
            card.appendChild(undoBtn);
        }

        const staffListDiv = document.createElement('div');
        staffListDiv.id = `staff-list-${order.id}`;
        staffListDiv.style.display = 'none';

        const staffNames = ["Nitesh", "Vicky", "Deepak", "Mohan", "Muthu"];
        staffNames.forEach(name => {
            const staffButton = document.createElement('button');
            staffButton.innerText = name;
            staffButton.onclick = () => takeOrder(order.id, name);
            staffListDiv.appendChild(staffButton);
        });

        card.appendChild(staffListDiv);

    } else if (order.stage === 'video-call') {
        card.innerHTML += `
            <input type="text" id="transportName-${order.id}" placeholder="Enter Transport Name" value="${order.transportName || ''}">
            <button class="vid-call-done-btn" id="done-btn-${order.id}" onclick="moveOrder(${order.id}, 'packing')">Video Call Done</button>
        `;
        card.innerHTML += `<button class="delete-btn" onclick="deleteOrder(${order.id})">Delete</button>`;
        if (order.history && order.history.length > 0) {
            card.innerHTML += `<button class="undo-btn" onclick="undoMove(${order.id})">Undo</button>`;
        }
        setTimeout(() => {
            const transportInput = document.getElementById(`transportName-${order.id}`);
            const doneButton = document.getElementById(`done-btn-${order.id}`);
            if (transportInput && doneButton) {
                transportInput.addEventListener('input', () => {
                    doneButton.disabled = transportInput.value.trim().length === 0;
                });
                doneButton.disabled = transportInput.value.trim().length === 0;
            }
        }, 0);
    } else if (order.stage === 'packing') {
        const dispatchBtn = document.createElement('button');
        dispatchBtn.className = 'dispatch-btn';
        dispatchBtn.innerText = 'Move to Dispatch';
        dispatchBtn.onclick = () => moveOrder(order.id, 'dispatch');
        dispatchBtn.disabled = !order.packingStaffName;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerText = 'Delete';
        deleteBtn.onclick = () => deleteOrder(order.id);

        const packingBtn = document.createElement('button');
        packingBtn.className = 'packing-done-btn';
        packingBtn.innerText = 'Packing Done By';
        packingBtn.onclick = () => {
            const staffList = document.getElementById(`packing-staff-list-${order.id}`);
            staffList.style.display = staffList.style.display === 'block' ? 'none' : 'block';
        };

        const undoBtn = document.createElement('button');
        undoBtn.className = 'undo-btn';
        undoBtn.innerText = 'Undo';
        undoBtn.onclick = () => undoMove(order.id);
        
        card.appendChild(packingBtn);
        card.appendChild(dispatchBtn);
        card.appendChild(deleteBtn);
        if (order.history && order.history.length > 0) {
            card.appendChild(undoBtn);
        }

        const staffListDiv = document.createElement('div');
        staffListDiv.id = `packing-staff-list-${order.id}`;
        staffListDiv.style.display = 'none';
        
        const staffNames = ["Nitesh", "Vicky", "Deepak", "Mohan", "Muthu"];
        staffNames.forEach(name => {
            const staffButton = document.createElement('button');
            staffButton.innerText = name;
            staffButton.onclick = () => packingDoneBy(order.id, name);
            staffListDiv.appendChild(staffButton);
        });

        card.appendChild(staffListDiv);
    } else if (order.stage === 'dispatch') {
        if (order.isConfirmed) {
             card.innerHTML += `
                <div class="top-right-buttons">
                    <button class="delete-btn" onclick="deleteOrder(${order.id})">Delete</button>
                </div>
            `;
        } else {
             card.innerHTML += `
                <input type="text" id="transportCopy-${order.id}" placeholder="Enter LLR Number" value="${order.transportCopy || ''}">
                <button class="export-btn" onclick="saveDispatchDetails(${order.id})">Confirm and Save</button>
                <button class="delete-btn" onclick="deleteOrder(${order.id})">Delete</button>
             `;
        }

        if (order.history && order.history.length > 0) {
            card.innerHTML += `<button class="undo-btn" onclick="undoMove(${order.id})">Undo</button>`;
        }
    }
    return card;
}

function exportData() {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    let csvRows = [];

    csvRows.push(["ID", "Customer Name", "CPU Details", "Contact Number", "EXTRA THING", "Staff Name", "Packing Staff Name", "Transport Name", "LLR Number", "Stage", "Timestamp"]);

    orders.forEach(order => {
        csvRows.push([
            order.id,
            order.customer,
            order.cpu,
            order.contact,
            order.extraThing,
            order.staffName,
            order.packingStaffName,
            order.transportName,
            order.transportCopy,
            order.stage,
            order.timestamp
        ]);
    });

    const csvString = csvRows.map(row =>
        row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `tracking_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function exportStageData(stage) {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const stageOrders = orders.filter(order => order.stage === stage);
    
    let csvRows = [];
    csvRows.push(["ID", "Customer Name", "CPU Details", "Contact Number", "EXTRA THING", "Staff Name", "Packing Staff Name", "Transport Name", "LLR Number", "Stage", "Timestamp"]);

    stageOrders.forEach(order => {
        csvRows.push([
            order.id,
            order.customer,
            order.cpu,
            order.contact,
            order.extraThing,
            order.staffName,
            order.packingStaffName,
            order.transportName,
            order.transportCopy,
            order.stage,
            order.timestamp
        ]);
    });

    const csvString = csvRows.map(row =>
        row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${stage}_tracking_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function takeOrder(id, staffName) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order) {
        order.staffName = staffName;
        localStorage.setItem('orders', JSON.stringify(orders));
        renderOrders('preparation');
    }
}

function packingDoneBy(id, staffName) {
    let orders = JSON.parse(localStorage.getItem('orders')) || [];
    const order = orders.find(o => o.id === id);
    if (order) {
        order.packingStaffName = staffName;
        localStorage.setItem('orders', JSON.stringify(orders));
        renderOrders('packing');
    }
}