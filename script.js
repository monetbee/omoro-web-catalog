// Language switching functionality
let currentLang = 'en';
let requestedLang = localStorage.getItem('omoroLang') === 'jp' ? 'jp' : 'en';
let japaneseContent;
let japaneseContentRequest;

// Set initial language on page load
document.addEventListener('DOMContentLoaded', () => {
    setLanguage(requestedLang);
    setupLanguageToggle();
    setupFormValidation();
    setupScrollAnimations();
    setupSmoothScroll();
});

function setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.addEventListener('click', () => {
            requestedLang = requestedLang === 'en' ? 'jp' : 'en';
            setLanguage(requestedLang);
        });
    }
}

function getJapaneseText(path) {
    const text = path.split('.').reduce((value, key) => value && value[key], japaneseContent);
    if (typeof text !== 'string') throw new Error(`Missing Japanese content: ${path}`);
    return text;
}

function loadJapaneseContent() {
    if (!japaneseContentRequest) {
        japaneseContentRequest = fetch('content/ja.json', { cache: 'no-cache' }).then(response => {
            if (!response.ok) throw new Error(`Japanese content request failed: ${response.status}`);
            return response.json();
        }).then(content => {
            japaneseContent = content;
            document.querySelectorAll('[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label], [data-i18n-content]').forEach(el => {
                ['i18n', 'i18nPlaceholder', 'i18nTitle', 'i18nAriaLabel', 'i18nContent'].forEach(key => {
                    if (el.dataset[key]) getJapaneseText(el.dataset[key]);
                });
            });
            [
                'validation.requiredFields', 'validation.invalidEmail', 'submissionMessage', 'emailSubjectPrefix',
                'emailLabels.name', 'emailLabels.email', 'emailLabels.projectType', 'emailLabels.complimentary',
                'emailLabels.yes', 'emailLabels.no', 'emailLabels.message'
            ].forEach(key => getJapaneseText(`contact.form.${key}`));
        }).catch(error => {
            japaneseContentRequest = undefined;
            throw error;
        });
    }
    return japaneseContentRequest;
}

async function setLanguage(lang) {
    if (lang === 'jp') {
        try {
            await loadJapaneseContent();
        } catch (error) {
            if (requestedLang === lang) {
                requestedLang = currentLang;
                console.error('Unable to load Japanese content:', error);
                alert('Unable to load Japanese content. Please check content/ja.json and try again.');
            }
            return;
        }
    }
    if (requestedLang !== lang) return;

    document.querySelectorAll('[data-en][data-i18n]').forEach(el => {
        if (lang === 'en') {
            if (el.tagName === 'OPTION') el.textContent = el.dataset.en;
            else el.innerHTML = el.dataset.en;
        } else {
            const lines = getJapaneseText(el.dataset.i18n).split('\n');
            el.replaceChildren();
            lines.forEach((line, index) => {
                if (index) el.appendChild(document.createElement('br'));
                el.appendChild(document.createTextNode(line));
            });
        }
    });

    document.querySelectorAll('[data-placeholder-en][data-i18n-placeholder]').forEach(el => {
        el.placeholder = lang === 'en' ? el.dataset.placeholderEn : getJapaneseText(el.dataset.i18nPlaceholder);
    });
    [['title', 'i18nTitle', 'originalTitle'], ['aria-label', 'i18nAriaLabel', 'originalAriaLabel'], ['content', 'i18nContent', 'originalContent']].forEach(([attribute, key, original]) => {
        document.querySelectorAll(`[data-${attribute === 'aria-label' ? 'i18n-aria-label' : `i18n-${attribute}`}]`).forEach(el => {
            el.setAttribute(attribute, lang === 'en' ? el.dataset[original] : getJapaneseText(el.dataset[key]));
        });
    });
    currentLang = lang;
    localStorage.setItem('omoroLang', lang);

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
            alert(currentLang === 'en' ? 'Please fill in all fields.' : getJapaneseText('contact.form.validation.requiredFields'));
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            alert(currentLang === 'en' ? 'Please enter a valid email address.' : getJapaneseText('contact.form.validation.invalidEmail'));
            return;
        }

        // Send data (in a real application, this would go to a backend)
        console.log('Form Data:', formData);

        // Create mailto link with form data
        const subject = currentLang === 'en' 
            ? `OMORO WEB Project Inquiry - ${formData.projectType}`
            : `${getJapaneseText('contact.form.emailSubjectPrefix')}${formData.projectType}`;
        
        const body = currentLang === 'en'
            ? `Name: ${formData.name}\nEmail: ${formData.email}\nProject Type: ${formData.projectType}\nComplementary Concept: ${formData.complimentary ? 'Yes' : 'No'}\n\nMessage:\n${formData.message}`
            : `${getJapaneseText('contact.form.emailLabels.name')}: ${formData.name}\n${getJapaneseText('contact.form.emailLabels.email')}: ${formData.email}\n${getJapaneseText('contact.form.emailLabels.projectType')}: ${formData.projectType}\n${getJapaneseText('contact.form.emailLabels.complimentary')}: ${getJapaneseText(`contact.form.emailLabels.${formData.complimentary ? 'yes' : 'no'}`)}\n\n${getJapaneseText('contact.form.emailLabels.message')}:\n${formData.message}`;

        const mailtoLink = `mailto:omoro.group@outlook.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        // Fallback: show success message and reset form
        alert(currentLang === 'en' 
            ? 'Thank you for your inquiry! We will be in touch shortly.' 
            : getJapaneseText('contact.form.submissionMessage'));
        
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
