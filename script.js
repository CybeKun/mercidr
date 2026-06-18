document.addEventListener('DOMContentLoaded', () => {
    // Definisi Elemen HTML
    const loginPage = document.getElementById('login-page');
    const appContainer = document.getElementById('app-container');
    const loginBtn = document.getElementById('login-btn');
    const passwordInput = document.getElementById('password-input');
    const errorMsg = document.getElementById('error-msg');

    const usbCable = document.getElementById('usb-cable');
    const usbPortArea = document.getElementById('usb-port-area');
    const ledIndicator = document.getElementById('led-indicator');
    const bootingScreen = document.getElementById('booting-screen');
    const bootingText = document.getElementById('booting-text');
    const tftVideo = document.getElementById('tft-video');
    const thankYouOverlay = document.getElementById('thank-you-overlay');
    const replayBtn = document.getElementById('replay-btn');
    const mainContainer = document.querySelector('.main-container');

    // State Simulasi
    let isDragging = false;
    let isPowered = false;
    
    // Simpan posisi awal kabel untuk sistem Replay
    let initialCableLeft = usbCable.style.left || '-15%';
    let initialCableTop = usbCable.style.top || '70%';

    /* LOGIN LOGIC */
    function handleLogin() {
        const password = passwordInput.value;
        if (password === 'nesscafein') {
            // UNLOCK VIDEO UNTUK IOS SAFARI
            // Di iOS, video dengan audio tidak bisa autoplay dari dalam setTimeout.
            // Kita harus memanggil play() setidaknya sekali tepat saat interaksi user (klik login).
            tftVideo.play().then(() => {
                tftVideo.pause();
                tftVideo.currentTime = 0;
            }).catch(e => console.log("Video unlock status:", e));

            // Sukses Login
            errorMsg.classList.add('hidden');
            loginPage.classList.add('hidden');
            
            // Tampilkan menu Arduino dengan jeda agar transisi terasa smooth
            setTimeout(() => {
                appContainer.classList.add('visible');
            }, 600);
        } else {
            // Gagal Login
            errorMsg.classList.remove('hidden');
            // Sedikit efek shake (getar) jika salah password
            loginPage.style.transform = "translateX(10px)";
            setTimeout(() => { loginPage.style.transform = "translateX(-10px)"; }, 100);
            setTimeout(() => { loginPage.style.transform = "translateX(10px)"; }, 200);
            setTimeout(() => { loginPage.style.transform = "translateX(0)"; }, 300);
        }
    }

    loginBtn.addEventListener('click', handleLogin);
    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });


    /* DRAG AND DROP LOGIC */
    
    usbCable.addEventListener('mousedown', dragStart);
    usbCable.addEventListener('touchstart', dragStart, { passive: false });

    window.addEventListener('mousemove', drag);
    window.addEventListener('touchmove', drag, { passive: false });
    window.addEventListener('mouseup', dragEnd);
    window.addEventListener('touchend', dragEnd);

    let startX, startY, initialMouseX, initialMouseY;

    function dragStart(e) {
        // Jangan di drag jika belum login (app belum muncul) atau sudah dicolok
        if (isPowered || !appContainer.classList.contains('visible')) return; 
        
        isDragging = true;
        
        if (e.type === 'touchstart') {
            initialMouseX = e.touches[0].clientX;
            initialMouseY = e.touches[0].clientY;
        } else {
            initialMouseX = e.clientX;
            initialMouseY = e.clientY;
        }

        const rect = usbCable.getBoundingClientRect();
        const containerRect = mainContainer.getBoundingClientRect();
        
        startX = rect.left - containerRect.left;
        startY = rect.top - containerRect.top;
        
        usbCable.style.left = startX + 'px';
        usbCable.style.top = startY + 'px';
    }

    function drag(e) {
        if (!isDragging || isPowered) return;
        
        if (e.type === 'touchmove') {
            e.preventDefault();
        }

        let currentMouseX, currentMouseY;
        if (e.type === 'touchmove') {
            currentMouseX = e.touches[0].clientX;
            currentMouseY = e.touches[0].clientY;
        } else {
            currentMouseX = e.clientX;
            currentMouseY = e.clientY;
        }

        const deltaX = currentMouseX - initialMouseX;
        const deltaY = currentMouseY - initialMouseY;

        const newLeft = startX + deltaX;
        const newTop = startY + deltaY;

        usbCable.style.left = newLeft + 'px';
        usbCable.style.top = newTop + 'px';

        checkSnapConnection();
    }

    function dragEnd(e) {
        if (!isDragging) return;
        isDragging = false;
        checkSnapConnection(); 
    }

    /* SNAP CONNECTION LOGIC */
    function checkSnapConnection() {
        if (isPowered) return;

        const cableRect = usbCable.getBoundingClientRect();
        const portRect = usbPortArea.getBoundingClientRect();

        const cableCenterX = cableRect.left + (cableRect.width / 2);
        const cableCenterY = cableRect.top + (cableRect.height / 2);
        
        const portCenterX = portRect.left + (portRect.width / 2);
        const portCenterY = portRect.top + (portRect.height / 2);

        const distance = Math.sqrt(Math.pow(cableCenterX - portCenterX, 2) + Math.pow(cableCenterY - portCenterY, 2));

        const threshold = 60;

        if (distance < threshold) {
            connectPower();
        }
    }

    function connectPower() {
        if (isPowered) return;
        isPowered = true;
        isDragging = false;

        const portRect = usbPortArea.getBoundingClientRect();
        const containerRect = mainContainer.getBoundingClientRect();
        const cableRect = usbCable.getBoundingClientRect();
        
        // Snap: Ujung kanan kabel masuk ke dalam port USB
        const snapX = (portRect.left - containerRect.left) + (portRect.width * 0.8) - cableRect.width;
        const snapY = (portRect.top - containerRect.top) - (cableRect.height / 2) + (portRect.height / 2);
        
        usbCable.style.left = snapX + 'px';
        usbCable.style.top = snapY + 'px';
        
        // Tambahkan class inserted untuk efek visual dipotong ujungnya
        usbCable.classList.add('inserted');

        /* LED INDICATOR */
        ledIndicator.classList.add('on');

        startBootSequence();
    }

    /* BOOTING ANIMATION */
    function startBootSequence() {
        bootingScreen.style.display = 'flex'; 
        
        const bootStages = [
            { text: "Booting...", time: 0 },
            { text: "Loading...", time: 800 },
            { text: "System Ready", time: 1600 }
        ];

        bootStages.forEach(stage => {
            setTimeout(() => {
                bootingText.textContent = stage.text;
            }, stage.time);
        });

        setTimeout(() => {
            bootingScreen.style.display = 'none';
            playTftVideo();
        }, 2200);
    }

    /* TFT VIDEO AREA */
    function playTftVideo() {
        tftVideo.style.display = 'block';
        
        tftVideo.play().catch(error => {
            console.error("Autoplay video dicegah oleh browser:", error);
            // Jika tetap diblokir (terutama iOS Chrome), tampilkan tombol play di layar TFT
            const playOverlay = document.getElementById('play-overlay');
            playOverlay.style.display = 'flex';
            
            const forcePlay = (e) => {
                if (e) e.preventDefault(); // Mencegah double trigger di mobile
                tftVideo.play();
                playOverlay.style.display = 'none';
            };
            
            // Gunakan touchend yang sangat reliable di iOS Chrome
            playOverlay.addEventListener('click', forcePlay);
            playOverlay.addEventListener('touchend', forcePlay);
        });
    }

    /* VIDEO END EVENT */
    tftVideo.addEventListener('ended', () => {
        tftVideo.style.display = 'none'; 
        showThankYouOverlay();
    });

    /* THANK YOU OVERLAY */
    function showThankYouOverlay() {
        thankYouOverlay.classList.add('show');
    }

    /* REPLAY SYSTEM */
    replayBtn.addEventListener('click', () => {
        thankYouOverlay.classList.remove('show');
        
        setTimeout(() => {
            isPowered = false;
            ledIndicator.classList.remove('on');
            tftVideo.style.display = 'none';
            tftVideo.currentTime = 0;
            
            usbCable.classList.remove('inserted');
            usbCable.style.left = initialCableLeft;
            usbCable.style.top = initialCableTop;
        }, 1500); 
    });
});
