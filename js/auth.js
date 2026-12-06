// ==========================================
// AUTH — SUPABASE LOGIN / SIGNUP / LOGOUT
// ==========================================

const SUPABASE_URL = 'https://xamijbwrojzrsbegplof.supabase.co';
const SUPABASE_KEY = 'sb_publishable_PNPiR55ozNpoeKCP5C2X0w_QaTg2-Rx';

let supabaseClient;

if (!window.supabaseClient) {
    window.supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
}

supabaseClient = window.supabaseClient;


// ==========================================
// USERNAME VALIDATION
// ==========================================

function validateUsername(username) {

    const bannedWords = [
        "fuck", "shit", "bitch", "nazi", "racist",
        "nigga", "nigger", "cunt", "motherfucker",
        "pussy", "dick", "cock", "asshole", "bullshit",
        "dumbass", "cocksucker", "dickhead", "faggot",
        "fucker", "fucked", "fucking", "jackass",
        "shite", "twat", "wanker", "dick-head",
        "child-fucker", "jeffreyepstein", "donaldtrump",
        "miakhalifa", "bullocks", "bastard",
        "arsehead", "arsehole"
    ];

    if (username.length < 3) {
        return "Username must be at least 3 characters.";
    }

    if (username.length > 15) {
        return "Username must be under 15 characters.";
    }

    if (!/^[a-z0-9_]+$/.test(username)) {
        return "Only lowercase letters, numbers, and underscores (_) are allowed.";
    }

    if (bannedWords.some(word => username.includes(word))) {
        return "This username contains restricted words. Please choose another.";
    }

    return null;
}


// ==========================================
// CHECK USERNAME AVAILABILITY
// ==========================================

async function checkUsernameAvailability(username) {

    const { data, error } = await supabaseClient
        .rpc('check_username_exists', {
            username_to_check: username
        });

    if (error) {
        console.error("Username check error:", error);
        return { error: "Error checking username. Try again." };
    }

    if (data) {
        return { error: "That username is already taken. Try another." };
    }

    return { available: true };
}


// ==========================================
// SAVE USERNAME
// ==========================================

async function saveUsernameToProfile(user, username) {

    const { error } = await supabaseClient
        .from('profiles')
        .update({ username: username })
        .eq('id', user.id);

    if (error) {
        console.error("Username save error:", error);
        return { error: "Couldn't save your username. Please try again." };
    }

    localStorage.setItem('illuminated_username', username);

    return { success: true };
}


// ==========================================
// SIGN UP
// ==========================================

window.signUpUser = async function(email, password) {

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password
    });

    if (error) {
        console.error('Signup error:', error.message);
        return { error: error.message };
    }

    return { data };
};


// ==========================================
// SIGN IN
// ==========================================

window.signInUser = async function(email, password) {

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        console.error('Login error:', error.message);
        return { error: error.message };
    }

    return { data };
};


// ==========================================
// SIGN OUT
// ==========================================

window.signOutUser = async function() {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        console.error('Logout error:', error.message);
    }

    return !error;
};


// ==========================================
// GET CURRENT USER
// ==========================================

window.getCurrentUser = async function() {

    const { data: { user } } = await supabaseClient.auth.getUser();

    return user;
};


// ==========================================
// POPULATE PROFILE
// ==========================================

window.populateProfile = async function() {

    const user = await window.getCurrentUser();

    if (!user) return;

    const { data: profile } = await supabaseClient
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .single();

    if (profile) {
        localStorage.setItem('illuminated_username', profile.username);
    }
};


// ==========================================
// LOGIN UI LOGIC
// ==========================================

let currentAuthMode = 'signin';

window.switchAuthTab = function(mode) {

    currentAuthMode = mode;

    const usernameInput = document.getElementById('auth-username');
    const heading = document.getElementById('login-form-heading');
    const passwordInput = document.getElementById('auth-password');

    document.getElementById('tab-signin')
        .classList.toggle('active', mode === 'signin');

    document.getElementById('tab-signup')
        .classList.toggle('active', mode === 'signup');

    usernameInput.hidden = mode !== 'signup';
    usernameInput.required = mode === 'signup';

    heading.textContent = mode === 'signup'
        ? "Let's make this space yours."
        : "Welcome back.";

    passwordInput.autocomplete = mode === 'signup'
        ? 'new-password'
        : 'current-password';

    document.getElementById('auth-submit').textContent =
        mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT';

    document.getElementById('auth-error').textContent = '';
};


// ==========================================
// HANDLE AUTH SUBMIT
// ==========================================

window.handleAuthSubmit = async function(event) {

    event.preventDefault();

    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const usernameInput = document.getElementById('auth-username');

    const username = usernameInput.value.trim().toLowerCase();

    const errorEl = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit');

    errorEl.textContent = '';

    submitBtn.disabled = true;
    submitBtn.textContent = '...';

    try {

        // SIGN IN

        if (currentAuthMode === 'signin') {

            const result = await window.signInUser(email, password);

            if (result.error) {
                errorEl.textContent = result.error;
                submitBtn.textContent = 'SIGN IN';
                submitBtn.disabled = false;
                return;
            }

            window.location.reload();
            return;
        }


        // SIGN UP

        const validationError = validateUsername(username);

        if (validationError) {
            errorEl.textContent = validationError;
            submitBtn.textContent = 'CREATE ACCOUNT';
            submitBtn.disabled = false;
            return;
        }

        const availability = await checkUsernameAvailability(username);

        if (availability.error) {
            errorEl.textContent = availability.error;
            submitBtn.textContent = 'CREATE ACCOUNT';
            submitBtn.disabled = false;
            return;
        }

        const result = await window.signUpUser(email, password);

        if (result.error) {
            errorEl.textContent = result.error;
            submitBtn.textContent = 'CREATE ACCOUNT';
            submitBtn.disabled = false;
            return;
        }

        const user = result.data.user;
        const session = result.data.session;

        if (session && user) {

            const saved = await saveUsernameToProfile(user, username);

            if (saved.error) {
                errorEl.textContent = saved.error;
                submitBtn.textContent = 'CREATE ACCOUNT';
                submitBtn.disabled = false;
                return;
            }

            window.location.reload();

        } else {

            localStorage.setItem(
                'illuminated_pending_username',
                username
            );

            errorEl.textContent =
                'Account created! Check your email to confirm your account.';

            submitBtn.textContent = 'CREATE ACCOUNT';
            submitBtn.disabled = false;
        }

    } catch (error) {

        console.error('Authentication error:', error);

        errorEl.textContent = 'Something went wrong. Please try again.';

        submitBtn.textContent =
            currentAuthMode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT';

        submitBtn.disabled = false;
    }
};


// ==========================================
// PAGE ROUTING
// ==========================================

function hideAllPages() {

    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
}

window.showStoryPage = function() {

    hideAllPages();
    document.body.classList.remove('app-active');

    document.getElementById('story-page').classList.add('active');
};

window.showLoginPage = function() {

    hideAllPages();
    document.body.classList.remove('app-active');

    document.getElementById('login-page').classList.add('active');
};

window.showAppPage = function() {

    hideAllPages();
    document.body.classList.add('app-active');

    document.getElementById('home-page').classList.add('active');
};


// ==========================================
// STORY PAGE BUTTONS
// ==========================================

window.enterTryMode = function() {

    showLoginPage();

    const hasVisitedBefore =
        localStorage.getItem('illuminated_has_visited') === 'true';

    if (hasVisitedBefore) {
        switchAuthTab('signin');
    } else {
        switchAuthTab('signup');

        localStorage.setItem('illuminated_has_visited', 'true');
    }
};

window.goToLogin = function() {

    showLoginPage();
    switchAuthTab('signin');
};


// ==========================================
// BOOT
// ==========================================

window.addEventListener('DOMContentLoaded', async () => {

    const user = await window.getCurrentUser();
    const INTRO_DURATION = 5000;

    if (user) {

        document.body.classList.add('logged-in');

        const { data: profile } = await supabaseClient
            .from('profiles')
            .select('username')
            .eq('id', user.id)
            .single();

        if (profile) {
            localStorage.setItem(
                'illuminated_username',
                profile.username
            );
        }

        setTimeout(() => {
            showAppPage();
        }, INTRO_DURATION);

    } else {

        setTimeout(() => {
            showStoryPage();
        }, INTRO_DURATION);
    }
});


// ==========================================
// LOGOUT
// ==========================================

window.handleLogout = async function() {

    await window.signOutUser();
    window.location.reload();
};

// ==========================================
// AI — CONNECTION TEST
// ==========================================

window.testIllumAI = async function() {

    console.log("Testing IlluminatEd AI...");

    const { data, error } = await supabaseClient.functions.invoke(
        'ai-generate',
        {
            body: {
                message: 'Explain photosynthesis in two simple sentences.'
            }
        }
    );

    if (error) {
        console.error("AI CONNECTION FAILED:", error);
        return;
    }

    console.log("AI CONNECTION SUCCESS!");
    console.log("AI RESPONSE:", data);
};