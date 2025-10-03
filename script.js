let swiper;
let selectedElement = null;
let isPointerDown = false;
let isDragging = false;
let dragOffset = { x: 0, y: 0 };
let dragStart = { x: 0, y: 0 };
let textCounter = 0;

// Initialize Swiper
function initSwiper() {
    swiper = new Swiper('.swiper', {
        direction: 'horizontal',
        loop: false,
        pagination: { el: '.swiper-pagination', clickable: true },
        on: { slideChange: deselectAll }
    });
}

// Initialize text elements
function initTextElements() {
    const cards = document.querySelectorAll('.card-canvas');
    cards.forEach(card => {
        const texts = card.querySelectorAll('.text-element');
        texts.forEach((text, index) => {
            // ensure each text element has an id
            if (!text.dataset.id) text.dataset.id = `text-${card.dataset.card}-${index}`;
            makeTextDraggable(text);
            makeTextSelectable(text);
        });
    });
}

// Use pointer events for robust dragging across mouse/touch/stylus
function makeTextDraggable(element) {
    // Prevent default touch behavior like scrolling while dragging
    element.style.touchAction = 'none';
    element.addEventListener('pointerdown', startDrag);
}

function makeTextSelectable(element) {
    // If a quick click occurs (no drag), select the element
    element.addEventListener('click', (e) => {
        if (!isDragging) selectText(element);
    });
}

function startDrag(e) {
    // Only for text elements
    if (!e.target.classList.contains('text-element')) return;
    e.preventDefault();

    const el = e.currentTarget;
    selectedElement = el;

    // Compute parent and element rects BEFORE removing transform
    const parent = selectedElement.parentElement;
    const parentRect = parent.getBoundingClientRect();
    const rect = selectedElement.getBoundingClientRect();

    // Convert the element's position to px so removing transform won't make it jump
    const currentLeftPx = rect.left - parentRect.left;
    const currentTopPx = rect.top - parentRect.top;
    selectedElement.style.left = currentLeftPx + 'px';
    selectedElement.style.top = currentTopPx + 'px';
    selectedElement.style.transform = 'none';

    // Prepare drag state
    isPointerDown = true;
    isDragging = false; // only becomes true after movement threshold
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
    // dragOffset is distance from pointer to element's top-left (used so cursor stays relative)
    dragOffset.x = e.clientX - rect.left;
    dragOffset.y = e.clientY - rect.top;

    // Select immediately (shows controls)
    selectText(selectedElement);

    // Capture pointer (when supported)
    if (e.pointerId && selectedElement.setPointerCapture) {
        try { selectedElement.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }

    document.addEventListener('pointermove', drag);
    document.addEventListener('pointerup', stopDrag);
}

function drag(e) {
    if (!isPointerDown || !selectedElement) return;

    // small threshold to distinguish click vs drag
    const dx = Math.abs(e.clientX - dragStart.x);
    const dy = Math.abs(e.clientY - dragStart.y);
    if (!isDragging && dx < 4 && dy < 4) return;
    if (!isDragging) isDragging = true;

    e.preventDefault();

    const parent = selectedElement.parentElement;
    const parentRect = parent.getBoundingClientRect();

    let x = e.clientX - parentRect.left - dragOffset.x;
    let y = e.clientY - parentRect.top - dragOffset.y;

    // clamp inside parent
    x = Math.max(0, Math.min(x, parent.offsetWidth - selectedElement.offsetWidth));
    y = Math.max(0, Math.min(y, parent.offsetHeight - selectedElement.offsetHeight));

    selectedElement.style.left = x + 'px';
    selectedElement.style.top = y + 'px';
}

function stopDrag(e) {
    if (!isPointerDown) return;

    // release pointer capture
    if (e && e.pointerId && selectedElement && selectedElement.releasePointerCapture) {
        try { selectedElement.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }

    document.removeEventListener('pointermove', drag);
    document.removeEventListener('pointerup', stopDrag);

    // if it was a quick click (no movement), ensure it's selected
    if (!isDragging && selectedElement) {
        selectText(selectedElement);
    }

    isPointerDown = false;
    isDragging = false;
}

// Selection helpers
function selectText(element) {
    deselectAll();
    selectedElement = element;
    element.classList.add('selected');
    showControls(element);
}

function deselectAll() {
    document.querySelectorAll('.text-element').forEach(el => el.classList.remove('selected'));
    selectedElement = null;
    hideControls();
}

// Controls
function showControls(element) {
    const controlsContent = document.getElementById('controlsContent');
    const cs = window.getComputedStyle(element);

    controlsContent.innerHTML = `
        <div class="control-group">
            <label>Text Content</label>
            <textarea id="textContent" oninput="updateText()">${element.textContent}</textarea>
        </div>
        <div class="control-group">
            <label>Font Family</label>
            <select id="fontFamily" onchange="updateStyle()">
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
                <option value="'Times New Roman'">Times New Roman</option>
                <option value="'Courier New'">Courier New</option>
                <option value="Verdana">Verdana</option>
                <option value="'Brush Script MT'">Brush Script</option>
                <option value="'Lucida Handwriting'">Lucida Handwriting</option>
                <option value="cursive">Cursive</option>
                <option value="sans-serif">Sans</option>
            </select>
        </div>
        <div class="control-group">
            <label>Font Size (px)</label>
            <input type="number" id="fontSize" value="${parseInt(cs.fontSize)}" onchange="updateStyle()">
        </div>
        <div class="control-group">
            <label>Color</label>
            <input type="color" id="fontColor" value="${rgbToHex(cs.color)}" onchange="updateStyle()">
        </div>
        <div class="control-group">
            <label>Text Align</label>
            <select id="textAlign" onchange="updateStyle()">
                <option value="left" ${cs.textAlign==='left'?'selected':''}>Left</option>
                <option value="center" ${cs.textAlign==='center'?'selected':''}>Center</option>
                <option value="right" ${cs.textAlign==='right'?'selected':''}>Right</option>
            </select>
        </div>
        <button class="delete-btn" onclick="deleteText()">Delete Text</button>
    `;
}

function hideControls() {
    const controlsContent = document.getElementById('controlsContent');
    controlsContent.innerHTML = `
        <div class="no-selection">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <p>Select a text element to edit its properties</p>
        </div>
    `;
}

function updateText() {
    if (!selectedElement) return;
    const val = document.getElementById('textContent').value;
    selectedElement.textContent = val;
}

function updateStyle() {
    if (!selectedElement) return;
    selectedElement.style.fontFamily = document.getElementById('fontFamily').value;
    selectedElement.style.fontSize = document.getElementById('fontSize').value + 'px';
    selectedElement.style.color = document.getElementById('fontColor').value;
    selectedElement.style.textAlign = document.getElementById('textAlign').value;
}

function addNewText() {
    const activeSlide = document.querySelector('.swiper-slide-active .card-canvas');
    if (!activeSlide) return;

    const newText = document.createElement('div');
    newText.classList.add('text-element');
    newText.textContent = 'New Text';
    // keep centered initial placement (50% + translate)
    newText.style.left = '50%';
    newText.style.top = '50%';
    newText.style.transform = 'translate(-50%, -50%)';
    newText.style.fontSize = '20px';
    newText.style.color = '#333';
    newText.style.textAlign = 'center';
    newText.dataset.id = `text-${activeSlide.dataset.card}-${Date.now()}`;

    activeSlide.appendChild(newText);
    makeTextDraggable(newText);
    makeTextSelectable(newText);
    selectText(newText);
}

// Helper function: rgb to hex
function rgbToHex(rgb) {
    const result = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(rgb);
    return result ? "#" + ((1 << 24) + (parseInt(result[1]) << 16) + (parseInt(result[2]) << 8) + parseInt(result[3])).toString(16).slice(1) : "#000000";
}

// Export card as image
function exportCard() {
    alert("Export feature is not implemented yet.");
}

// Init
initSwiper();
initTextElements();
