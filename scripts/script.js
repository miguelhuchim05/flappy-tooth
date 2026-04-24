const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startMessage = document.getElementById('start-message');

function resize() {
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = canvas.parentElement.offsetHeight;
}
window.addEventListener('resize', resize);
resize();

// ==========================================================
// 🛠️ AJUSTES DE DIFICULTAD Y CONTROL
// ==========================================================
const GRAVITY = 0.45;
const JUMP_FORCE = -6.8;
const GAME_SPEED = 3.1;
const CLOUD_SPEED = 1.2;     // Velocidad de las nubes (Efecto Parallax)

const MARGIN_X = 23;         // Hitbox: Recorta los lados
const MARGIN_Y = 22;         // Hitbox: Recorta arriba/abajo
const DEBUG_MODE = false;    // Cambia a 'true' para ver la caja roja de colisión
// ==========================================================

// --- SISTEMA DE CARGA DE IMÁGENES ---
const images = {};
let loadedImagesCount = 0;
const imagesToLoad = [
    { name: 'normal', src: 'assets/normal.svg' },
    { name: 'crash', src: 'assets/crashed.svg' },
    { name: 'lollipop', src: 'assets/lollipop.svg' },
    { name: 'cloud', src: 'assets/cloud.svg' } // Asegúrate de tener este archivo creado
];

startMessage.innerHTML = "Cargando recursos...";
startMessage.style.display = 'block';

imagesToLoad.forEach(img => {
    const imageElement = new Image();
    imageElement.src = img.src;

    imageElement.onload = () => {
        images[img.name] = imageElement;
        loadedImagesCount++;

        if (loadedImagesCount === imagesToLoad.length) {
            startMessage.innerHTML = "¡Toca para Volar!";
            draw(); // Dibuja el primer frame con las imágenes cargadas
        }
    };

    imageElement.onerror = () => {
        startMessage.innerHTML = "⚠️ Error al cargar: " + img.src + "<br><span style='font-size:14px'>Si estás en tu PC, usa un servidor local (Live Server).</span>";
    };
});

// --- VARIABLES DEL JUEGO ---
let gameActive = false;
let canRestart = false;
let score = 0;
let animationFrameId;

let tooth = {
    x: 50,
    y: canvas.height / 2,
    w: 75,
    h: 75,
    velocity: 0
};

let pipes = [];
let clouds = []; // Arreglo para guardar las nubes

const pipeWidth = 65;
const pipeGap = 200;

// --- FUNCIONES DE INICIO Y GENERACIÓN ---
function init() {
    tooth.y = canvas.height / 2;
    tooth.velocity = 0;
    score = 0;
    pipes = [];
    clouds = []; // Limpiamos las nubes al reiniciar
    scoreElement.innerText = score;
    gameActive = true;
    canRestart = false;
    startMessage.style.display = 'none'; // Oculta el modal

    // Generar algunas nubes iniciales para que el cielo no esté vacío al empezar
    createCloud(canvas.width / 2);
    createCloud(canvas.width);

    loop();
}

function createPipe() {
    const minH = 80;
    const maxH = canvas.height - pipeGap - minH;
    const h = Math.floor(Math.random() * (maxH - minH + 1)) + minH;
    pipes.push({ x: canvas.width, top: h, bottom: canvas.height - h - pipeGap, passed: false });
}

function createCloud(startX = canvas.width) {
    const yPos = Math.random() * (canvas.height / 2); // Solo en la mitad superior
    const cloudWidth = 80 + Math.random() * 60; // Tamaño aleatorio
    const cloudHeight = cloudWidth / 2;

    clouds.push({
        x: startX,
        y: yPos,
        w: cloudWidth,
        h: cloudHeight
    });
}

// 🛡️ LÓGICA DE COLISIÓN
function checkCollision(pipe) {
    const tLeft = tooth.x + MARGIN_X;
    const tRight = tooth.x + tooth.w - MARGIN_X;
    const tTop = tooth.y + MARGIN_Y;
    const tBottom = tooth.y + tooth.h - MARGIN_Y;

    const pLeft = pipe.x;
    const pRight = pipe.x + pipeWidth;
    const pTopEdge = pipe.top;
    const pBottomEdge = canvas.height - pipe.bottom;

    if (tRight > pLeft && tLeft < pRight) {
        if (tTop < pTopEdge || tBottom > pBottomEdge) {
            return true;
        }
    }
    return false;
}

// --- ACTUALIZACIÓN DE FÍSICAS ---
function update() {
    if (!gameActive) return;

    // Gravedad del Diente
    tooth.velocity += GRAVITY;
    tooth.y += tooth.velocity;

    // Colisión con límites (Suelo/Techo)
    if (tooth.y + tooth.h - 10 > canvas.height || tooth.y + 10 < 0) {
        gameOver();
    }

    // Generar Nubes de forma espaciada
    if (clouds.length === 0 || clouds[clouds.length - 1].x < canvas.width - 200 - (Math.random() * 150)) {
        createCloud();
    }

    // Mover Nubes
    for (let i = 0; i < clouds.length; i++) {
        clouds[i].x -= CLOUD_SPEED;
    }
    // Eliminar nubes fuera de pantalla
    clouds = clouds.filter(cloud => cloud.x + cloud.w > 0);

    // Generar Paletas
    if (pipes.length === 0 || pipes[pipes.length - 1].x < canvas.width - 240) {
        createPipe();
    }

    // Mover Paletas y verificar colisiones
    for (let i = 0; i < pipes.length; i++) {
        let pipe = pipes[i];
        pipe.x -= GAME_SPEED;

        if (checkCollision(pipe)) {
            gameOver();
            break;
        }

        // Puntos
        if (!pipe.passed && pipe.x + pipeWidth < tooth.x) {
            score++;
            scoreElement.innerText = score;
            pipe.passed = true;
        }
    }
    // Eliminar paletas fuera de pantalla
    pipes = pipes.filter(pipe => pipe.x + pipeWidth > 0);
}

// --- DIBUJAR EN PANTALLA ---
function draw() {
    if (loadedImagesCount < imagesToLoad.length) return;

    // 1. PINTAR EL CIELO AZUL (Degradado)
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#74b9ff"); // Azul vibrante arriba
    grad.addColorStop(1, "#c8d6e5"); // Bruma clara abajo
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. DIBUJAR NUBES (Al fondo)
    clouds.forEach(cloud => {
        ctx.drawImage(images.cloud, cloud.x, cloud.y, cloud.w, cloud.h);
    });

    // 3. DIBUJAR PALETAS (Con proporción corregida de SVG largo)
    const pipeImgHeight = pipeWidth * 10; // Mantiene el caramelo circular perfecto
    pipes.forEach(pipe => {
        // Paleta superior (invertida)
        ctx.save();
        ctx.translate(pipe.x + pipeWidth/2, pipe.top);
        ctx.scale(1, -1);
        ctx.drawImage(images.lollipop, -pipeWidth/2, 0, pipeWidth, pipeImgHeight);
        ctx.restore();

        // Paleta inferior
        ctx.drawImage(images.lollipop, pipe.x, canvas.height - pipe.bottom, pipeWidth, pipeImgHeight);
    });

    // 4. DIBUJAR DIENTE
    const currentImg = gameActive ? images.normal : images.crash;
    ctx.drawImage(currentImg, tooth.x, tooth.y, tooth.w, tooth.h);

    // 5. MODO DEBUG (Caja roja de colisiones)
    if (DEBUG_MODE) {
        ctx.strokeStyle = "rgba(255, 0, 0, 0.8)";
        ctx.lineWidth = 2;
        ctx.strokeRect(
            tooth.x + MARGIN_X,
            tooth.y + MARGIN_Y,
            tooth.w - (MARGIN_X * 2),
            tooth.h - (MARGIN_Y * 2)
        );
    }
}

// --- BUCLE PRINCIPAL ---
function loop() {
    update();
    draw();
    if (gameActive) {
        animationFrameId = requestAnimationFrame(loop);
    }
}

function gameOver() {
    gameActive = false;
    cancelAnimationFrame(animationFrameId);
    draw();

    // Delay antes de permitir reiniciar
    setTimeout(() => {
        canRestart = true;
        startMessage.style.display = 'block';
        startMessage.innerHTML = "¡UPS! 🍭<br>Puntos: " + score + "<br><br><span style='font-size:18px'>Toca para reiniciar</span>";
    }, 600);
}

// --- CONTROLES ---
function handleInput(e) {
    if(e.type === 'touchstart') e.preventDefault();

    if (loadedImagesCount < imagesToLoad.length) return;

    if (!gameActive && canRestart) {
        init();
    } else if (!gameActive && !canRestart && score === 0) {
        init(); // Primer inicio
    } else if (gameActive) {
        tooth.velocity = JUMP_FORCE;
    }
}

canvas.addEventListener('touchstart', handleInput, { passive: false });
canvas.addEventListener('mousedown', handleInput);