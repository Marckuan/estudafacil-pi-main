// =============================================
// SCRIPT.JS - ESTUDAFÁCIL FRONTEND LOGIC
// =============================================

// ---------------------------------------------
// CONFIG & STATE
// ---------------------------------------------

const API_BASE_URL = "http://localhost:3000/api";

let state = {
  currentUser: null,
  subjects: [], // Subjects with their tasks nested
};

// ---------------------------------------------
// DATE FORMATTING FUNCTIONS - CORRIGIDAS
// ---------------------------------------------

function formatDateToDisplay(dateString) {
    if (!dateString) return '';
    
    // Se já estiver no formato DD/MM/AAAA, retorna como está
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
        return dateString;
    }
    
    // Se estiver no formato YYYY-MM-DD, converte para DD/MM/AAAA
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    }
    
    // Para outros formatos, tenta usar JavaScript Date
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
}

function formatDateToISO(dateString) {
    if (!dateString) return '';
    
    // Se estiver no formato DD/MM/AAAA, converte diretamente para YYYY-MM-DD
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
        const [day, month, year] = dateString.split('/');
        // Converte diretamente sem usar Date() para evitar problemas de fuso horário
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // Se já estiver no formato YYYY-MM-DD, retorna como está
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
    }
    
    // Para outros formatos, tenta usar Date (fallback)
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    return date.toISOString().split('T')[0];
}

function isValidDate(dateString) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) return false;
    
    const [day, month, year] = dateString.split('/').map(Number);
    
    // Validações básicas
    if (day < 1 || day > 31) return false;
    if (month < 1 || month > 12) return false;
    if (year < 1900 || year > 2100) return false;
    
    // Validação mais precisa dos dias do mês
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day > daysInMonth) return false;
    
    return true;
}

function handleDateInput(e) {
    const input = e.target.value.replace(/\D/g, ''); 
    
    if (input.length === 0) {
        e.target.value = '';
        return;
    }
    
    let formatted = '';
    
    // Formata baseado no número de dígitos
    if (input.length <= 2) {
        formatted = input;
    } else if (input.length <= 4) {
        formatted = `${input.substring(0, 2)}/${input.substring(2)}`;
    } else if (input.length <= 8) {
        formatted = `${input.substring(0, 2)}/${input.substring(2, 4)}/${input.substring(4, 8)}`;
    } else {
        // Se tiver mais de 8 dígitos, trunca
        formatted = `${input.substring(0, 2)}/${input.substring(2, 4)}/${input.substring(4, 8)}`;
    }
    
    // Atualiza o valor apenas se mudou
    if (e.target.value !== formatted) {
        e.target.value = formatted;
    }
}

function handleDateKeyDown(e) {
    // Permite todas as teclas de controle, navegação e edição
    if ([8, 9, 13, 16, 17, 18, 19, 20, 27, 33, 34, 35, 36, 37, 38, 39, 40, 45, 46, 91, 92, 93, 144].includes(e.keyCode)) {
        return;
    }
    
    // Permite Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
    if (e.ctrlKey) {
        return;
    }
    
    // Permite apenas números
    if ((e.keyCode < 48 || e.keyCode > 57) && (e.keyCode < 96 || e.keyCode > 105)) {
        e.preventDefault();
    }
}

// ---------------------------------------------
// DOM ELEMENTS
// ---------------------------------------------

const dom = {
  welcomeScreen: document.getElementById("welcome-screen"),
  loginScreen: document.getElementById("login-screen"),
  registerScreen: document.getElementById("register-screen"),
  recoveryScreen: document.getElementById("recovery-screen"),
  mainScreen: document.getElementById("main-screen"),
  profileScreen: document.getElementById("profile-screen"),
  changePasswordScreen: document.getElementById("change-password-screen"),

  subjectsList: document.getElementById("subjects-list"),
  calendar: document.getElementById("calendar"),

  userGreeting: document.getElementById("user-greeting"),
  userEmail: document.getElementById("user-email"),
  navButtons: document.getElementById("nav-buttons"),

  loginForm: document.getElementById("login-form"),
  registerForm: document.getElementById("register-form"),
  subjectForm: document.getElementById("subject-form"),
  taskForm: document.getElementById("task-form"),
  changePasswordForm: document.getElementById("change-password-form"),

  subjectModal: null,
  taskModal: null,
  confirmModal: null
};

// ---------------------------------------------
// MODAL FUNCTIONS
// ---------------------------------------------

function closeSubjectModal() {
  if (dom.subjectModal) {
    dom.subjectModal.hide();
  }
}

function closeTaskModal() {
  if (dom.taskModal) {
    dom.taskModal.hide();
  }
}

function closeConfirmModal() {
  if (dom.confirmModal) {
    dom.confirmModal.hide();
  }
}

// ---------------------------------------------
// INITIALIZATION
// ---------------------------------------------

document.addEventListener("DOMContentLoaded", function() {
  console.log('✅ DOM Carregado - Iniciando app...');
  
  // Inicializar modais do Bootstrap CORRETAMENTE
  try {
    const subjectModalEl = document.getElementById("subjectModal");
    const taskModalEl = document.getElementById("taskModal");
    const confirmModalEl = document.getElementById("confirmModal");
    
    if (subjectModalEl) {
      dom.subjectModal = new bootstrap.Modal(subjectModalEl);
      console.log('✅ Modal de disciplina inicializado');
    }
    
    if (taskModalEl) {
      dom.taskModal = new bootstrap.Modal(taskModalEl);
      console.log('✅ Modal de tarefa inicializado');
    }
    
    if (confirmModalEl) {
      dom.confirmModal = new bootstrap.Modal(confirmModalEl);
      console.log('✅ Modal de confirmação inicializado');
    }
  } catch (error) {
    console.error('❌ Erro ao inicializar modais:', error);
  }
  
  addEventListeners();
  initializeApp();
});

function initializeApp() {
  console.log('🔄 Inicializando app...');
  const storedUser = localStorage.getItem("estudafacil_current_user");
  if (storedUser) {
    state.currentUser = JSON.parse(storedUser);
    showMainScreen();
  } else {
    showWelcome();
  }
}

function addEventListeners() {
  console.log('📝 Adicionando event listeners...');
  
  // Formulários com verificação
  if (dom.loginForm) {
    console.log('✅ Login form encontrado');
    dom.loginForm.addEventListener("submit", handleLogin);
  } else {
    console.log('❌ Login form NÃO encontrado');
  }
  
  if (dom.registerForm) {
    console.log('✅ Register form encontrado');
    dom.registerForm.addEventListener("submit", handleRegister);
  } else {
    console.log('❌ Register form NÃO encontrado');
  }
  
  if (dom.subjectForm) {
    dom.subjectForm.addEventListener("submit", handleSubjectSubmit);
  }
  
  if (dom.taskForm) {
    dom.taskForm.addEventListener("submit", handleTaskSubmit);
  }
  
  if (dom.changePasswordForm) {
    dom.changePasswordForm.addEventListener("submit", handleChangePassword);
  }
}

// ---------------------------------------------
// NAVIGATION FUNCTIONS
// ---------------------------------------------

function showWelcome() {
  hideAllScreens();
  if (dom.welcomeScreen) dom.welcomeScreen.classList.remove("d-none");
}

function showLogin() {
  hideAllScreens();
  if (dom.loginScreen) dom.loginScreen.classList.remove("d-none");
}

function showRegister() {
  hideAllScreens();
  if (dom.registerScreen) dom.registerScreen.classList.remove("d-none");
}

function showRecovery() {
  hideAllScreens();
  if (dom.recoveryScreen) dom.recoveryScreen.classList.remove("d-none");
}

function showMainScreen() {
  hideAllScreens();
  if (dom.mainScreen) dom.mainScreen.classList.remove("d-none");
  if (dom.navButtons) dom.navButtons.style.display = "flex";
  loadUserData();
  fetchDataAndRender();
}

function showProfile() {
  hideAllScreens();
  if (dom.profileScreen) dom.profileScreen.classList.remove("d-none");
  if (dom.navButtons) dom.navButtons.style.display = "flex";
  loadProfileData();
}

function showChangePassword() {
  hideAllScreens();
  if (dom.changePasswordScreen) dom.changePasswordScreen.classList.remove("d-none");
  if (dom.navButtons) dom.navButtons.style.display = "flex";
}

function showDeleteAccount() {
  if (confirm("Tem certeza que deseja excluir sua conta? Esta ação é irreversível e todos os seus dados serão perdidos.")) {
    deleteAccount();
  }
}

function hideAllScreens() {
  const screens = [
    dom.welcomeScreen,
    dom.loginScreen,
    dom.registerScreen,
    dom.recoveryScreen,
    dom.mainScreen,
    dom.profileScreen,
    dom.changePasswordScreen,
  ];
  screens.forEach((screen) => {
    if (screen) screen.classList.add("d-none");
  });
  if (dom.navButtons) dom.navButtons.style.display = "none";
}

// ---------------------------------------------
// API HELPER
// ---------------------------------------------

async function apiCall(endpoint, options = {}) {
  console.log(`🌐 API Call: ${endpoint}`);
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return response.json();
    }
    return;
  } catch (error) {
    console.error(`❌ API call to ${endpoint} failed:`, error);
    alert(`Error: ${error.message}`);
    throw error;
  }
}

// ---------------------------------------------
// AUTHENTICATION & PROFILE
// ---------------------------------------------

async function handleLogin(e) {
  console.log('🔐 Tentando login...');
  e.preventDefault();
  
  // Método seguro - busca elementos por ID
  const email = document.getElementById('login-email')?.value;
  const password = document.getElementById('login-password')?.value;
  
  console.log('📧 Email:', email);
  
  if (!email || !password) {
    alert('Por favor, preencha email e senha');
    return;
  }

  try {
    const data = await apiCall("/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    
    state.currentUser = data.user;
    localStorage.setItem("estudafacil_current_user", JSON.stringify(data.user));
    
    if (dom.loginForm) dom.loginForm.reset();
    showMainScreen();
  } catch (error) {
    console.error('Erro no login:', error);
  }
}

async function handleRegister(e) {
  console.log('📝 Tentando registro...');
  e.preventDefault();
  
  const name = document.getElementById('register-name')?.value;
  const email = document.getElementById('register-email')?.value;
  const password = document.getElementById('register-password')?.value;
  const confirmPassword = document.getElementById('register-confirm')?.value;

  console.log('👤 Nome:', name);
  console.log('📧 Email:', email);

  if (!name || !email || !password) {
    alert('Por favor, preencha todos os campos');
    return;
  }

  if (password !== confirmPassword) {
    alert('As senhas não coincidem');
    return;
  }

  try {
    await apiCall("/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    
    alert("Cadastro realizado com sucesso! Faça o login para continuar.");
    if (dom.registerForm) dom.registerForm.reset();
    showLogin();
  } catch (error) {
    console.error('Erro no registro:', error);
  }
}

function logout() {
  localStorage.removeItem("estudafacil_current_user");
  state.currentUser = null;
  state.subjects = [];
  showWelcome();
}

function loadProfileData() {
  if (!state.currentUser) return;
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const profileEditName = document.getElementById("profile-edit-name");
  const profileEditEmail = document.getElementById("profile-edit-email");
  
  if (profileName) profileName.textContent = state.currentUser.name;
  if (profileEmail) profileEmail.textContent = state.currentUser.email;
  if (profileEditName) profileEditName.value = state.currentUser.name;
  if (profileEditEmail) profileEditEmail.value = state.currentUser.email;
}

async function updateProfile() {
  const name = document.getElementById("profile-edit-name")?.value;
  const email = document.getElementById("profile-edit-email")?.value;
  if (!name || !email) return alert("Nome e email são obrigatórios.");

  try {
    const { user } = await apiCall(`/users/${state.currentUser.id}`, {
      method: "PUT",
      body: JSON.stringify({ name, email }),
    });
    state.currentUser.name = user.name;
    state.currentUser.email = user.email;
    localStorage.setItem("estudafacil_current_user", JSON.stringify(state.currentUser));
    alert("Perfil atualizado com sucesso!");
    loadUserData();
    loadProfileData();
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
  }
}

async function handleChangePassword(event) {
  event.preventDefault();
  const currentPassword = document.getElementById("current-password")?.value;
  const newPassword = document.getElementById("new-password")?.value;
  const confirmNewPassword = document.getElementById("confirm-new-password")?.value;

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    return alert("Todos os campos são obrigatórios");
  }

  if (newPassword !== confirmNewPassword) {
    return alert("As novas senhas não coincidem.");
  }

  try {
    await apiCall(`/users/${state.currentUser.id}/password`, {
      method: "PUT",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    alert("Senha alterada com sucesso!");
    if (dom.changePasswordForm) dom.changePasswordForm.reset();
    showProfile();
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
  }
}

async function deleteAccount() {
  const confirmation = prompt("Esta ação é irreversível. Para confirmar, digite sua senha:");
  if (confirmation === null) return;

  try {
    await apiCall(`/users/${state.currentUser.id}`, {
      method: "DELETE",
      body: JSON.stringify({ password: confirmation }),
    });
    alert("Sua conta foi deletada com sucesso.");
    logout();
  } catch (error) {
    console.error('Erro ao deletar conta:', error);
  }
}

// ---------------------------------------------
// DATA LOADING & RENDERING
// ---------------------------------------------

function loadUserData() {
  if (!state.currentUser) return;
  if (dom.userGreeting) dom.userGreeting.textContent = state.currentUser.name.split(" ")[0];
  if (dom.userEmail) dom.userEmail.textContent = state.currentUser.email;
}

async function fetchDataAndRender() {
  if (!state.currentUser) return;
  try {
    const { subjects } = await apiCall(`/users/${state.currentUser.id}/subjects`);
    const subjectsWithTasks = await Promise.all(
      subjects.map(async (subject) => {
        const { tasks } = await apiCall(`/subjects/${subject.id}/tasks`);
        return { ...subject, tasks: tasks || [] };
      })
    );
    state.subjects = subjectsWithTasks;
    renderAll();
  } catch (error) {
    console.error("Failed to fetch data:", error);
    logout();
  }
}

function renderAll() {
  renderSubjects();
  renderUpcomingTasks();
}

function renderSubjects() {
  if (!dom.subjectsList) return;
  dom.subjectsList.innerHTML = "";

  if (state.subjects.length === 0) {
    dom.subjectsList.innerHTML = `
      <div class="col-12 text-center">
        <div class="card">
          <div class="card-body">
            <h5>Nenhuma disciplina cadastrada</h5>
            <p class="text-muted">Clique em "Nova Disciplina" para começar!</p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  state.subjects.forEach((subject) => {
    const subjectCard = `
      <div class="col-md-6 col-lg-4 mb-4">
        <div class="card subject-card h-100" style="border-left-color: ${subject.color}">
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <h5 class="card-title">${subject.name}</h5>
              <div class="dropdown">
                <button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">⚙️</button>
                <ul class="dropdown-menu">
                  <li><a class="dropdown-item" href="#" onclick="showSubjectModal(${subject.id})">✏️ Editar</a></li>
                  <li><a class="dropdown-item text-danger" href="#" onclick="deleteSubject(${subject.id})">🗑️ Excluir</a></li>
                </ul>
              </div>
            </div>
            
            <p class="text-muted small">Criada em: ${formatDateToDisplay(subject.created_at)}</p>
            <p class="small"><strong>${subject.tasks.length}</strong> tarefa(s)</p>
            
            <button class="btn btn-sm btn-outline-primary mb-2 w-100" onclick="showTaskModal(${subject.id})">
              ➕ Nova Tarefa
            </button>
            
            <div class="tasks-container flex-grow-1">
              ${
                subject.tasks.length === 0
                  ? '<p class="text-muted small">Nenhuma tarefa ainda</p>'
                  : subject.tasks.map((task) => `
                    <div class="task-item ${task.completed ? "completed" : ""}" style="border-left-color: ${subject.color}">
                      <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                          <input type="checkbox" ${task.completed ? "checked" : ""} onchange="toggleTaskCompletion(${subject.id}, ${task.id})" class="form-check-input me-2">
                          <strong>${task.title}</strong>
                          <br>
                          <small>${formatDateToDisplay(task.due_date)} | ⏰ ${task.due_time || "Sem horário"}</small>
                          ${task.description ? `<br><small class="text-muted">${task.description}</small>` : ""}
                        </div>
                        <div class="btn-group btn-group-sm">
                          <button class="btn btn-outline-warning btn-sm" onclick="showTaskModal(${subject.id}, ${task.id})">✏️</button>
                          <button class="btn btn-outline-danger btn-sm" onclick="deleteTask(${subject.id}, ${task.id})">🗑️</button>
                        </div>
                      </div>
                    </div>
                  `).join("")
              }
            </div>
          </div>
        </div>
      </div>
    `;
    dom.subjectsList.innerHTML += subjectCard;
  });
}

function renderUpcomingTasks() {
  if (!dom.calendar) return;

  const allTasks = state.subjects.flatMap((subject) =>
    subject.tasks.map((task) => ({
      ...task,
      subjectName: subject.name,
      subjectColor: subject.color,
    }))
  );

  allTasks.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

  if (allTasks.length === 0) {
    dom.calendar.innerHTML = '<p class="text-muted text-center">Nenhuma tarefa futura encontrada.</p>';
    return;
  }

  dom.calendar.innerHTML = allTasks.map((task) => `
    <div class="task-item ${task.completed ? "completed" : ""}" style="border-left: 4px solid ${task.subjectColor}">
      <div class="d-flex justify-content-between align-items-start">
        <div class="flex-grow-1">
          <input type="checkbox" ${task.completed ? "checked" : ""} onchange="toggleTaskCompletion(${task.subject_id}, ${task.id})" class="form-check-input me-2">
          <strong>${task.title}</strong> (${task.subjectName})
          <br>
          <small>Prazo: ${formatDateToDisplay(task.due_date)} ${task.due_time || ""}</small>
        </div>
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-warning btn-sm" onclick="showTaskModal(${task.subject_id}, ${task.id})">✏️</button>
          <button class="btn btn-outline-danger btn-sm" onclick="deleteTask(${task.subject_id}, ${task.id})">🗑️</button>
        </div>
      </div>
    </div>
  `).join("");
}

// ---------------------------------------------
// SUBJECTS CRUD
// ---------------------------------------------

function showSubjectModal(subjectId) {
  if (!dom.subjectForm) return;
  dom.subjectForm.reset();
  if (subjectId) {
    const subject = state.subjects.find((s) => s.id === subjectId);
    if (!subject) return;
    document.getElementById("subject-name").value = subject.name;
    document.getElementById("subject-color").value = subject.color;
    dom.subjectForm.setAttribute("data-editing-id", subject.id);
    document.getElementById("subjectModalLabel").textContent = "Editar Disciplina";
  } else {
    dom.subjectForm.removeAttribute("data-editing-id");
    document.getElementById("subjectModalLabel").textContent = "Nova Disciplina";
  }
  if (dom.subjectModal) dom.subjectModal.show();
}

async function handleSubjectSubmit(e) {
  e.preventDefault();
  const name = document.getElementById("subject-name")?.value.trim();
  const color = document.getElementById("subject-color")?.value;
  const subjectId = e.target.dataset.editingId;
  try {
    if (subjectId) {
      await apiCall(`/users/${state.currentUser.id}/subjects/${subjectId}`, {
        method: "PUT",
        body: JSON.stringify({ name, color }),
      });
    } else {
      await apiCall(`/users/${state.currentUser.id}/subjects`, {
        method: "POST",
        body: JSON.stringify({ name, color }),
      });
    }
    if (dom.subjectModal) dom.subjectModal.hide();
    fetchDataAndRender();
  } catch (error) {
    console.error('Erro ao salvar disciplina:', error);
  }
}

async function deleteSubject(subjectId) {
  if (!confirm("Tem certeza que deseja excluir esta disciplina? Todas as tarefas associadas serão perdidas.")) return;
  try {
    await apiCall(`/users/${state.currentUser.id}/subjects/${subjectId}`, {
      method: "DELETE",
    });
    fetchDataAndRender();
  } catch (error) {
    console.error('Erro ao deletar disciplina:', error);
  }
}

// ---------------------------------------------
// TASKS CRUD
// ---------------------------------------------

function showTaskModal(subjectId, taskId) {
  if (!dom.taskForm) return;
  dom.taskForm.reset();
  dom.taskForm.setAttribute("data-subject-id", subjectId);

  const subjectSelect = document.getElementById("task-subject");
  if (subjectSelect) {
    subjectSelect.innerHTML = state.subjects.map((s) =>
      `<option value="${s.id}" ${s.id === subjectId ? "selected" : ""}>${s.name}</option>`
    ).join("");
  }

  const dateInput = document.getElementById('task-date');
  if (dateInput) {
    dateInput.removeEventListener('input', handleDateInput);
    dateInput.removeEventListener('keydown', handleDateKeyDown);
    dateInput.addEventListener('input', handleDateInput);
    dateInput.addEventListener('keydown', handleDateKeyDown);
  }

  if (taskId) {
    const subject = state.subjects.find((s) => s.id === subjectId);
    if (!subject) return;
    const task = subject.tasks.find((t) => t.id === taskId);
    if (!task) return;

    document.getElementById("taskModalLabel").textContent = "Editar Tarefa";
    document.getElementById("task-title").value = task.title;
    document.getElementById("task-description").value = task.description;
    document.getElementById("task-date").value = formatDateToDisplay(task.due_date);
    document.getElementById("task-time").value = task.due_time;
    dom.taskForm.setAttribute("data-editing-id", taskId);
    if (subjectSelect) subjectSelect.disabled = true;
  } else {
    document.getElementById("taskModalLabel").textContent = "Nova Tarefa";
    dom.taskForm.removeAttribute("data-editing-id");
    if (subjectSelect) subjectSelect.disabled = false;
    
    // Define a data atual como padrão para novas tarefas
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    document.getElementById("task-date").value = `${day}/${month}/${year}`;
  }
  if (dom.taskModal) dom.taskModal.show();
}

async function handleTaskSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const taskId = form.dataset.editingId;
  const subjectId = document.getElementById("task-subject")?.value;

  const userDateInput = document.getElementById("task-date")?.value;
  if (!isValidDate(userDateInput)) {
    return alert("Por favor, digite uma data válida no formato DD/MM/AAAA.");
  }

  // Converte para ISO SEM usar Date() para evitar problemas de fuso horário
  const [day, month, year] = userDateInput.split('/');
  const dueDateISO = `${year}-${month}-${day}`;

  const taskData = {
    title: document.getElementById("task-title")?.value.trim(),
    description: document.getElementById("task-description")?.value.trim(),
    due_date: dueDateISO, // Usa a conversão direta
    due_time: document.getElementById("task-time")?.value,
  };

  if (!taskData.title || !taskData.due_date || !subjectId) {
    return alert("Título, data e disciplina são obrigatórios.");
  }

  try {
    if (taskId) {
      const originalSubjectId = form.dataset.subjectId;
      await apiCall(`/subjects/${originalSubjectId}/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify(taskData),
      });
    } else {
      await apiCall(`/subjects/${subjectId}/tasks`, {
        method: "POST",
        body: JSON.stringify(taskData),
      });
    }
    if (dom.taskModal) dom.taskModal.hide();
    fetchDataAndRender();
  } catch (error) {
    console.error('Erro ao salvar tarefa:', error);
  }
}

async function deleteTask(subjectId, taskId) {
  if (!confirm("Tem certeza que deseja excluir esta tarefa?")) return;
  try {
    await apiCall(`/subjects/${subjectId}/tasks/${taskId}`, {
      method: "DELETE",
    });
    fetchDataAndRender();
  } catch (error) {
    console.error('Erro ao deletar tarefa:', error);
  }
}

async function toggleTaskCompletion(subjectId, taskId) {
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) return;
  const task = subject.tasks.find((t) => t.id === taskId);
  if (!task) return;
  const updatedTask = { ...task, completed: !task.completed };
  try {
    await apiCall(`/subjects/${subjectId}/tasks/${taskId}`, {
      method: "PUT",
      body: JSON.stringify(updatedTask),
    });
    fetchDataAndRender();
  } catch (error) {
    console.error("Failed to update task completion:", error);
  }
}

// ---------------------------------------------
// HTML Onclick Functions
// ---------------------------------------------
function showAddSubject() {
  showSubjectModal();
}