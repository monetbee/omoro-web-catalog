// Language switching functionality
let currentLang = localStorage.getItem('omoroLang') || 'en';

// Set initial language on page load
document.addEventListener('DOMContentLoaded', () => {
    setLanguage(currentLang);
    setupLanguageToggle();
    setupFormValidation();
    setupScrollAnimations();
    setupSmoothScroll();
});

function setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.addEventListener('click', () => {
            currentLang = currentLang === 'en' ? 'jp' : 'en';
            localStorage.setItem('omoroLang', currentLang);
            setLanguage(currentLang);
        });
    }
}

function setLanguage(lang) {
    // Update all elements with data-en and data-jp attributes
    document.querySelectorAll('[data-en][data-jp]').forEach(el => {
        const text = lang === 'en' ? el.dataset.en : el.dataset.jp;
        
        // Handle different element types
        if (el.tagName === 'INPUT') {
            el.placeholder = text;
        } else if (el.tagName === 'OPTION') {
            el.textContent = text;
        } else if (el.tagName === 'TEXTAREA') {
            el.placeholder = text;
        } else {
            el.innerHTML = text;
        }
    });

    document.querySelectorAll('[data-placeholder-en][data-placeholder-jp]').forEach(el => {
        el.setAttribute('placeholder', lang === 'en' ? el.dataset.placeholderEn : el.dataset.placeholderJp);
    });

    // Update language toggle button
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.textContent = lang === 'en' ? 'EN / JP' : 'JP / EN';
    }

    // Update document lang attribute
    document.documentElement.lang = lang === 'en' ? 'en' : 'ja';
}

// Form submission handler
function setupFormValidation() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        // Collect form data
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            projectType: document.getElementById('projectType').value,
            message: document.getElementById('message').value,
            complimentary: document.getElementById('complimentary-checkbox').checked,
            language: currentLang
        };

        // Validate required fields
        if (!formData.name || !formData.email || !formData.projectType || !formData.message) {
            alert(currentLang === 'en' ? 'Please fill in all fields.' : 'すべてのフィールドに入力してください。');
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            alert(currentLang === 'en' ? 'Please enter a valid email address.' : '有効なメールアドレスを入力してください。');
            return;
        }

        // Send data (in a real application, this would go to a backend)
        console.log('Form Data:', formData);

        // Create mailto link with form data
        const subject = currentLang === 'en' 
            ? `OMORO WEB Project Inquiry - ${formData.projectType}`
            : `OMORO WEB プロジェクトお問い合わせ - ${formData.projectType}`;
        
        const body = currentLang === 'en'
            ? `Name: ${formData.name}\nEmail: ${formData.email}\nProject Type: ${formData.projectType}\nComplementary Concept: ${formData.complimentary ? 'Yes' : 'No'}\n\nMessage:\n${formData.message}`
            : `お名前: ${formData.name}\nメール: ${formData.email}\nプロジェクトタイプ: ${formData.projectType}\n無料コンセプト提案に興味あり: ${formData.complimentary ? 'はい' : 'いいえ'}\n\nメッセージ:\n${formData.message}`;

        const mailtoLink = `mailto:omoro.group@outlook.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        // Fallback: show success message and reset form
        alert(currentLang === 'en' 
            ? 'Thank you for your inquiry! We will be in touch shortly.' 
            : 'お問い合わせありがとうございます。すぐにご連絡いたします。');
        
        // Open mailto client
        window.location.href = mailtoLink;

        // Reset form
        form.reset();
    });
}

// Smooth scroll for anchor links
function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;

            const target = document.querySelector(href);
            if (!target) return;

            e.preventDefault();
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    });
}

// Scroll animations
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe elements
    document.querySelectorAll('.service-item, .concept-featured').forEach(el => {
        el.classList.add('scroll-animate');
        observer.observe(el);
    });
}

// Add subtle parallax effect on mouse move (hero section only)
document.addEventListener('mousemove', (e) => {
    const heroHeadline = document.querySelector('.hero-headline');
    if (!heroHeadline) return;

    const rect = heroHeadline.getBoundingClientRect();
    const isInViewport = rect.top <= window.innerHeight && rect.bottom >= 0;

    if (isInViewport) {
        const moveX = (e.clientX - window.innerWidth / 2) * 0.002;
        const moveY = (e.clientY - window.innerHeight / 2) * 0.002;
        heroHeadline.style.transform = `translate(${moveX}px, ${moveY}px)`;
    }
});

// Add hover effects to concept cards/links
document.querySelectorAll('a[href^="concept-"]').forEach(link => {
    link.addEventListener('mouseenter', function() {
        const preview = this.closest('.concept-featured')?.querySelector('.concept-preview-frame');
        if (preview) {
            preview.style.transform = 'scale(1.02)';
            preview.style.transition = 'transform 0.4s ease-out';
        }
    });
    link.addEventListener('mouseleave', function() {
        const preview = this.closest('.concept-featured')?.querySelector('.concept-preview-frame');
        if (preview) {
            preview.style.transform = 'scale(1)';
        }
    });
});

// Analytics tracking (optional)
function trackEvent(eventName, eventData = {}) {
    console.log(`Event: ${eventName}`, eventData);
    // In a production environment, integrate with Google Analytics, Mixpanel, etc.
}

// Track concept views
document.querySelectorAll('a[href^="concept-"]').forEach(link => {
    link.addEventListener('click', function() {
        const conceptName = this.getAttribute('href').replace('concept-', '').replace('.html', '');
        trackEvent('concept_viewed', { concept: conceptName });
    });
});
