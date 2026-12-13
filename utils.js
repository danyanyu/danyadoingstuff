document.addEventListener('DOMContentLoaded', () => {
    const containers = document.querySelectorAll('.card-container');
    const modal = document.getElementById('modal');
    const modalImg = document.getElementById('modalImg');
    const modalVideo = document.getElementById('modalVideo');

    function openModal(src, isVideo = false) {
        if (!modal) return;

        if (isVideo && modalVideo) {
            modalImg.style.display = 'none';
            modalVideo.style.display = 'block';
            modalVideo.src = src;
            modalVideo.play().catch(() => {});
        } else if (modalImg) {
            if (modalVideo) {
                modalVideo.pause();
                modalVideo.style.display = 'none';
            }
            modalImg.style.display = 'block';
            modalImg.src = src;
        }
        modal.classList.add('active');
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('active');
        setTimeout(() => {
            if (!modal.classList.contains('active')) {
                if (modalImg) modalImg.src = '';
                if (modalVideo) {
                    modalVideo.pause();
                    modalVideo.src = '';
                }
            }
        }, 250);
    }

    if (modal && modalImg) {
        modal.addEventListener('click', closeModal);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) {
                closeModal();
            }
        });
    }

    if (!containers.length) return;

    const mediaObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            const media = entry.target;
            const fullSrc = media.dataset.src;

            if (fullSrc) {
                if (media.tagName === 'VIDEO') {
                    media.src = fullSrc;
                    media.load();
                    media.addEventListener('loadeddata', () => {
                        media.classList.remove('lazy-blur');
                        media.play().catch(() => {}); // запускаем воспроизведение
                        renderAllMasonry(true);// перерассчет при загрузке медиа
                    }, { once: true });
                } else {
                    const fullImg = new Image();
                    fullImg.src = fullSrc;
                    fullImg.onload = () => {
                        media.src = fullSrc;
                        media.classList.remove('lazy-blur');
                        renderAllMasonry(true);// перерассчет при загрузке медиа
                    };
                }
                media.removeAttribute('data-src');
            }
            observer.unobserve(media);
        });
    }, { rootMargin: '100px' });
    
    const galleries = Array.from(containers).map(container => {
        const cards = Array.from(container.querySelectorAll('.photo-card'));

        cards.forEach(card => {
            const media = card.querySelector('.Image');
            if (!media) return;

            // Запускаем отслеживание ленивой загрузки
            if (media.dataset.src) {
                mediaObserver.observe(media);
            }

            // При клике открываем полноразмерное фото (из data-src, если еще не прогрузилось, или из src)
            card.addEventListener('click', () => {
                const isVideo = media.tagName === 'VIDEO';
                openModal(media.dataset.src || media.src, isVideo);
            });
        });

        return {
            element: container,
            cards: cards,
            currentCols: 0
        };
    });

    function renderAllMasonry(force = false) {
        const width = document.documentElement.clientWidth;
        const maxCols = width <= 500 ? 1 : (width <= 1000 ? 2 : 3);

        galleries.forEach(gallery => {
            const totalImages = gallery.cards.length;
            if (!totalImages) return;

            const colsCount = Math.min(maxCols, totalImages);

            if (!force && colsCount === gallery.currentCols) return;
            gallery.currentCols = colsCount;

            gallery.element.innerHTML = '';

            const columns = [];
            const colHeights = new Array(colsCount).fill(0);

            for (let i = 0; i < colsCount; i++) {
                const col = document.createElement('div');
                col.className = 'masonry-col';
                gallery.element.appendChild(col);
                columns.push(col);
            }

            gallery.cards.forEach(card => {
                const media = card.querySelector('.Image');
                let minColIndex = 0;
                for (let i = 1; i < colsCount; i++) {
                    if (colHeights[i] < colHeights[minColIndex]) {
                        minColIndex = i;
                    }
                }

                columns[minColIndex].appendChild(card);
                //console.log("added image "+media.getAttribute("data-src")+" to column "+minColIndex+" with height "+ colHeights[minColIndex])

                const w = Number(media.getAttribute('width')) || img.naturalWidth || 1;
                const h = Number(media.getAttribute('height')) || img.naturalHeight || 1;
                colHeights[minColIndex] += (h/w) + 0.15;
            });
        });
    }

    /*galleries.forEach(gallery => {
        gallery.images.forEach(img => {
            if (!img.complete) {
                img.addEventListener('load', () => renderAllMasonry(true));
            }
        });
    });*/

    window.addEventListener('resize', () => renderAllMasonry(false));
    renderAllMasonry(true);
});

document.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('footer');
    if (!footer) return;

    const allStripes = Array.from(footer.querySelectorAll('.palette'));
    if (allStripes.length < 3) return;

    const baseCardColor = getComputedStyle(allStripes[2]).backgroundColor;
    const baseCaptionColor = 'var(--darkest)';

    // Создаем контейнер для фоновых слоев
    const curtainContainer = document.createElement('div');
    curtainContainer.className = 'bg-curtain-container';
    document.body.prepend(curtainContainer);
    const layers = [];

    allStripes.forEach((stripe, index) => {
        if (!stripe.dataset.trigger) return;

        const curtain = document.createElement('div');
        curtain.className = 'bg-curtain';
        curtain.style.backgroundColor = getComputedStyle(stripe).backgroundColor;
        curtain.style.zIndex = index + 1;
        const duration = 1.0 + (index * 0.6);
        curtain.style.transitionDuration = `${duration}s`;

        curtainContainer.appendChild(curtain);

        // Берем цвет рамки на 2 полоски ниже (index + 2), если не вышли за пределы массива
        const cardStripe = allStripes[index + 2] || allStripes[allStripes.length - 1];
        const cardColor = getComputedStyle(cardStripe).backgroundColor;

        // На первых шагах (когда рамка #p3 или #p4) текст можно оставить темным или сразу сделать светлым
        const captionColor = index >= 1 ? 'white' : 'var(--darkest)';

        layers.push({
            trigger: Number(stripe.dataset.trigger),
            curtain: curtain,
            cardColor: cardColor,
            captionColor: captionColor,
            duration: `${duration}s`
        });
    });
    layers.sort((a, b) => a.trigger - b.trigger);

    let ticking = false;
    let lastCardColor = baseCardColor;
    let lastScrollPercent = 0;

    function animateCardWave(oldColor, newColor, isGoingDown) {
        const cards = document.querySelectorAll('.photo-card');

        cards.forEach(card => {
            card.classList.remove('anim-up', 'anim-down', 'prep-up', 'prep-down');
            card.classList.add(isGoingDown ? 'prep-up' : 'prep-down');
        });
        if (isGoingDown) {
            // Мотаем вниз: сверху старый цвет, снизу наплывает новый
            document.body.style.setProperty('--top-card-bg', oldColor);
            document.body.style.setProperty('--bottom-card-bg', newColor);
        } else {
            // Мотаем вверх: сверху возвращается новый (предыдущий) цвет, снизу уходит старый
            document.body.style.setProperty('--top-card-bg', newColor);
            document.body.style.setProperty('--bottom-card-bg', oldColor);
        }

        // 3. На следующем кадре запускаем движение в нужную сторону
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                cards.forEach(card => {
                    card.classList.remove('prep-up', 'prep-down');
                    card.classList.add(isGoingDown ? 'anim-up' : 'anim-down');
                });
            });
        });
    }

    function updateCurtains() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

        let activeCardColor = baseCardColor;
        let activeCaptionColor = baseCaptionColor;
        let activeDuration = '0.55s';

        const isGoingDown = scrollPercent >= lastScrollPercent;
        lastScrollPercent = scrollPercent;

        layers.forEach(layer => {
            if (scrollPercent >= layer.trigger) {
                activeDuration = layer.duration;
                layer.curtain.classList.add('active');
                activeCardColor = layer.cardColor;
                activeCaptionColor = layer.captionColor;
            } else {
                layer.curtain.classList.remove('active');
            }
        });

        if (activeCardColor !== lastCardColor) {
            document.body.style.setProperty('--wave-duration', activeDuration);
            animateCardWave(lastCardColor, activeCardColor, isGoingDown);
            document.body.style.setProperty('--current-caption-color', activeCaptionColor);
            lastCardColor = activeCardColor;
        }

        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateCurtains);
            ticking = true;
        }
    }, { passive: true });

    window.addEventListener('resize', updateCurtains);
    updateCurtains();
});
