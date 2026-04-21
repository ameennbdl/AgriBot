// Configuration
const API_URL = 'http://localhost:8000/api/chat';

// DOM Elements
const messagesContainer = document.getElementById('messagesContainer');
const welcomeScreen = document.getElementById('welcomeScreen');
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');
const imageUpload = document.getElementById('imageUpload');
const imagePreviewArea = document.getElementById('imagePreviewArea');
const previewImage = document.getElementById('previewImage');
const removeImageBtn = document.getElementById('removeImageBtn');
const imageFilename = document.getElementById('imageFilename');
const newChatBtn = document.getElementById('newChatBtn');
const historyList = document.getElementById('historyList');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const sidebar = document.querySelector('.sidebar');

// State
let currentImage = null;
let conversations = [];
let currentConversationId = null;

// Load conversations from localStorage
function loadConversations() {
    const saved = localStorage.getItem('agribot_conversations');
    if (saved) {
        conversations = JSON.parse(saved);
        renderHistory();
    }
}

// Save conversations to localStorage
function saveConversations() {
    localStorage.setItem('agribot_conversations', JSON.stringify(conversations));
}

// Render conversation history with delete button
function renderHistory() {
    if (!historyList) return;
    
    historyList.innerHTML = '';
    conversations.forEach(conv => {
        const item = document.createElement('div');
        item.className = 'history-item';
        
        const span = document.createElement('span');
        span.textContent = conv.title;
        span.style.cursor = 'pointer';
        span.style.flex = '1';
        span.onclick = () => loadConversation(conv.id);
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-conv-btn';
        deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deleteConversation(conv.id);
        };
        
        item.appendChild(span);
        item.appendChild(deleteBtn);
        historyList.appendChild(item);
    });
}

// Delete single conversation
function deleteConversation(id) {
    if (confirm('Supprimer cette conversation ?')) {
        conversations = conversations.filter(c => c.id !== id);
        
        if (currentConversationId === id) {
            currentConversationId = null;
            newConversation();
        }
        
        saveConversations();
        renderHistory();
    }
}

// Clear all history
function clearAllHistory() {
    if (confirm('⚠️ Supprimer TOUTES les conversations ? Cette action est irréversible.')) {
        conversations = [];
        currentConversationId = null;
        saveConversations();
        renderHistory();
        newConversation();
    }
}

// Load a conversation
function loadConversation(id) {
    const conv = conversations.find(c => c.id === id);
    if (conv) {
        currentConversationId = id;
        renderMessages(conv.messages);
        welcomeScreen.style.display = 'none';
    }
}

// Render messages
function renderMessages(messages) {
    messagesContainer.innerHTML = '';
    welcomeScreen.style.display = 'none';
    
    messages.forEach(msg => {
        addMessageToUI(msg.text, msg.sender, msg.image);
    });
}

// Create new conversation
function newConversation() {
    currentConversationId = Date.now().toString();
    const newConv = {
        id: currentConversationId,
        title: `Conversation ${conversations.length + 1}`,
        messages: [],
        timestamp: Date.now()
    };
    conversations.unshift(newConv);
    saveConversations();
    renderHistory();
    
    messagesContainer.innerHTML = '';
    welcomeScreen.style.display = 'flex';
    currentImage = null;
    imagePreviewArea.style.display = 'none';
}

// Add message to UI
function addMessageToUI(text, sender, imageData = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const content = document.createElement('div');
    content.className = 'message-content';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
    
    const textDiv = document.createElement('div');
    textDiv.className = 'message-text';
    textDiv.innerHTML = text.replace(/\n/g, '<br>');
    
    content.appendChild(avatar);
    content.appendChild(textDiv);
    
    if (imageData && sender === 'user') {
        const img = document.createElement('img');
        img.src = imageData;
        img.className = 'message-image';
        content.appendChild(img);
    }
    
    messageDiv.appendChild(content);
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
}

// Add message and save to conversation
function addMessage(text, sender, imageData = null) {
    addMessageToUI(text, sender, imageData);
    
    if (currentConversationId) {
        let conv = conversations.find(c => c.id === currentConversationId);
        if (conv) {
            conv.messages.push({ text, sender, image: imageData, timestamp: Date.now() });
            if (conv.messages.length === 1 && sender === 'user') {
                conv.title = text.substring(0, 30) + (text.length > 30 ? '...' : '');
            }
            saveConversations();
            renderHistory();
        }
    }
}

// Show loading indicator
function showLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message bot';
    loadingDiv.id = 'loadingMessage';
    
    loadingDiv.innerHTML = `
        <div class="message-content">
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-text">
                <div class="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                <p style="margin-top: 8px; font-size: 12px; color: #6b7280;">Analyse en cours... peut prendre jusqu'à 2 minutes</p>
            </div>
        </div>
    `;
    
    messagesContainer.appendChild(loadingDiv);
    scrollToBottom();
}

// Hide loading indicator
function hideLoading() {
    const loading = document.getElementById('loadingMessage');
    if (loading) loading.remove();
}

// Scroll to bottom
function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Send message
async function sendMessage() {
    const prompt = promptInput.value.trim();
    
    if (!prompt && !currentImage) {
        return;
    }
    
    if (!currentImage) {
        addMessage('⚠️ Veuillez sélectionner une image à analyser.', 'bot');
        return;
    }
    
    if (currentImage.size > 2 * 1024 * 1024) {
        addMessage('⚠️ L\'image est trop volumineuse (>2 Mo). Veuillez utiliser une image plus petite.', 'bot');
        return;
    }
    
    if (currentImage.size > 1 * 1024 * 1024) {
        addMessage('⏳ L\'image est volumineuse (>1 Mo). L\'analyse peut prendre jusqu\'à 2 minutes...', 'bot');
    }
    
    if (welcomeScreen.style.display !== 'none') {
        welcomeScreen.style.display = 'none';
        if (!currentConversationId) {
            newConversation();
        }
    }
    
    const reader = new FileReader();
    reader.onload = async (e) => {
        const imageData = e.target.result;
        addMessage(prompt || 'Analyse cette image', 'user', imageData);
        
        promptInput.value = '';
        promptInput.style.height = 'auto';
        
        imagePreviewArea.style.display = 'none';
        const imageFile = currentImage;
        currentImage = null;
        imageUpload.value = '';
        
        showLoading();
        
        try {
            const formData = new FormData();
            formData.append('prompt', prompt || 'Analyse cette image');
            formData.append('image', imageFile);
            
            const response = await fetch(API_URL, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            hideLoading();
            
            if (data.success === false) {
                addMessage(`❌ ${data.response}`, 'bot');
            } else {
                addMessage(data.response || data.message || 'Pas de réponse', 'bot');
            }
            
        } catch (error) {
            hideLoading();
            addMessage(`❌ Erreur: Impossible de contacter l'API. Vérifiez que le serveur est lancé sur ${API_URL}`, 'bot');
        }
    };
    reader.readAsDataURL(currentImage);
}

// Event listeners
sendBtn.addEventListener('click', sendMessage);
promptInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

promptInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 150) + 'px';
});

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        if (file.size > 5 * 1024 * 1024) {
            alert('L\'image est trop volumineuse (>5 Mo). Veuillez en choisir une plus petite.');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
            imageFilename.textContent = file.name;
            imagePreviewArea.style.display = 'block';
            currentImage = file;
        };
        reader.readAsDataURL(file);
    }
});

removeImageBtn.addEventListener('click', () => {
    imagePreviewArea.style.display = 'none';
    previewImage.src = '';
    currentImage = null;
    imageUpload.value = '';
});

newChatBtn.addEventListener('click', () => {
    newConversation();
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('mobile-open');
    }
});

document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
        promptInput.value = chip.textContent;
        promptInput.dispatchEvent(new Event('input'));
    });
});

settingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('active');
});

document.querySelector('.close-modal').addEventListener('click', () => {
    settingsModal.classList.remove('active');
});

settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        settingsModal.classList.remove('active');
    }
});

document.getElementById('apiUrl')?.addEventListener('change', (e) => {
    localStorage.setItem('agribot_api_url', e.target.value);
    location.reload();
});

if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
    });
}

document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768) {
        if (sidebar && !sidebar.contains(e.target) && !mobileMenuBtn?.contains(e.target)) {
            sidebar.classList.remove('mobile-open');
        }
    }
});

async function checkAPI() {
    const statusIndicator = document.querySelector('.status-indicator');
    const statusText = document.querySelector('.api-status span');
    
    try {
        const response = await fetch('http://localhost:8000/health');
        if (response.ok) {
            statusIndicator?.classList.add('online');
            if (statusText) statusText.textContent = 'LLaVA - Connecté';
        } else {
            if (statusText) statusText.textContent = 'LLaVA - Hors ligne';
        }
    } catch (error) {
        if (statusText) statusText.textContent = 'LLaVA - Déconnecté';
    }
}

const savedUrl = localStorage.getItem('agribot_api_url');
if (savedUrl) {
    const apiUrlInput = document.getElementById('apiUrl');
    if (apiUrlInput) apiUrlInput.value = savedUrl;
}

// Clear all history button
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', clearAllHistory);
}

// Initialize
loadConversations();
if (!currentConversationId || conversations.length === 0) {
    newConversation();
}
checkAPI();
setInterval(checkAPI, 30000);