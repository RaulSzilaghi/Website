const container = document.querySelector('.image-container');

if (container) {
  container.addEventListener('mousemove', (e) => {
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    container.style.setProperty('--mouse-x', `${x}%`);
    container.style.setProperty('--mouse-y', `${y}%`);
  });
}

const currentPage = window.location.pathname.split('/').pop();

document.querySelectorAll('.nav-item').forEach(item => {
    const itemPage = item.getAttribute('href');
    if (itemPage === currentPage) {
        item.classList.add('active');
    }
});

window.addEventListener("scroll", () => {
  const container = document.querySelector(".timeline-container");
  const progressLine = document.getElementById("progressLine");
  const timelineItems = document.querySelectorAll(".timeline-item");

  if (!container || !progressLine || timelineItems.length === 0) return;

  const containerRect = container.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const center = viewportHeight / 2;

  let activeIndex = 0;
  let closestDistance = Infinity;

  timelineItems.forEach((item, index) => {
    const itemRect = item.getBoundingClientRect();
    const itemCenter = itemRect.top + itemRect.height / 2;
    const distance = Math.abs(itemCenter - center);

    if (distance < closestDistance) {
      closestDistance = distance;
      activeIndex = index;
    }
  });

  timelineItems.forEach((item, index) => {
    item.classList.toggle("active", index === activeIndex);
    item.classList.toggle("passed", index < activeIndex);
  });

  const activeDot = timelineItems[activeIndex].querySelector(".timeline-dot");
  const road = document.querySelector(".timeline-road");
  if (activeDot && road) {
    const dotRect = activeDot.getBoundingClientRect();
    const roadRect = road.getBoundingClientRect();
    const progressHeight = dotRect.top + dotRect.height / 2 - roadRect.top;
    progressLine.style.height = `${Math.max(0, Math.min(progressHeight, roadRect.height))}px`;
  }
});

window.dispatchEvent(new Event("scroll"));

const contactForm = document.querySelector('.contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const subject = contactForm.querySelector('input[name="subject"]').value.trim();
    const message = contactForm.querySelector('textarea[name="message"]').value.trim();

    const recipient = 'raulszilaghi@yahoo.com';
    const mailSubject = subject ? subject : 'Contact request';
    const mailBody = encodeURIComponent(`Message:
${message}`);

    const mailtoLink = `mailto:${recipient}?subject=${encodeURIComponent(mailSubject)}&body=${mailBody}`;
    window.location.href = mailtoLink;
  });
}

const hobbies = [
  { label: 'Basketball', sub: 'Sport und Bewegung',      model: 'Basketball.glb',    scale: 1.0 },
  { label: 'Zeichnen', sub: 'Kreativität', model: 'Pencile.glb',        scale: 1.0 },
  { label: 'Blender',      sub: 'Kreativität',           model: 'Blender.glb',    scale: 1.0 },
  { label: 'Gaming',     sub: 'Strategie und Spass',     model: 'Controller.glb',    scale: 1.0 },
];

const canvas = document.getElementById('hobby-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(400, 340);
renderer.outputEncoding = THREE.sRGBEncoding;
canvas.style.touchAction = 'none';
canvas.style.cursor = 'grab';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 400 / 340, 0.1, 100);
camera.position.set(0, 0, 4.5);

scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const dir = new THREE.DirectionalLight(0xffffff, 1.0);
dir.position.set(3, 5, 3);
scene.add(dir);

const loader = new THREE.GLTFLoader();
let current = 0, mesh = null, transitioning = false, spinSpeed = 0.008;
let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;

canvas.addEventListener('pointerdown', (event) => {
  isDragging = true;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('pointermove', (event) => {
  if (!isDragging || !mesh) return;
  const deltaX = event.clientX - lastPointerX;
  const deltaY = event.clientY - lastPointerY;
  mesh.rotation.y += deltaX * 0.006;
  mesh.rotation.x += deltaY * 0.006;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
});

const stopDragging = (event) => {
  if (!isDragging) return;
  isDragging = false;
  canvas.style.cursor = 'grab';
  canvas.releasePointerCapture(event.pointerId);
};

canvas.addEventListener('pointerup', stopDragging);
canvas.addEventListener('pointercancel', stopDragging);
canvas.addEventListener('pointerleave', (event) => {
  if (isDragging) stopDragging(event);
});

function loadModel(idx, callback) {
  loader.load(hobbies[idx].model, (gltf) => {
    const model = gltf.scene;

    // Modell automatisch zentrieren und skalieren
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = (2.5 / maxDim) * hobbies[idx].scale;

    model.scale.setScalar(scale);
    model.position.sub(center.multiplyScalar(scale));

    callback(model);
  });
}

function spawnModel(idx) {
  if (mesh) scene.remove(mesh);
  mesh = null;

  loadModel(idx, (model) => {
    mesh = model;
    scene.add(mesh);
    document.getElementById('hobby-lbl').textContent = hobbies[idx].label;
    document.getElementById('hobby-sub').textContent = hobbies[idx].sub;
    updateDots();
    canvas.style.opacity = '1';
  });
}

function goto(idx) {
  if (transitioning) return;
  transitioning = true;
  canvas.style.opacity = '0';

  setTimeout(() => {
    current = (idx + hobbies.length) % hobbies.length;
    spawnModel(current);
    setTimeout(() => {
      transitioning = false;
    }, 350);
  }, 300);
}

function updateDots() {
  const row = document.getElementById('hobby-dots');
  row.innerHTML = '';
  hobbies.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot' + (i === current ? ' active' : '');
    d.onclick = () => goto(i);
    row.appendChild(d);
  });
}

document.getElementById('hobby-next').onclick = () => goto(current + 1);
document.getElementById('hobby-prev').onclick = () => goto(current - 1);

spawnModel(0);

(function animate() {
  requestAnimationFrame(animate);
  if (mesh && !isDragging) mesh.rotation.y += spinSpeed;
  renderer.render(scene, camera);
})();