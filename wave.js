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
            //сверху старый цвет, снизу наплывает новый
            document.body.style.setProperty('--top-card-bg', oldColor);
            document.body.style.setProperty('--bottom-card-bg', newColor);
        } else {
            //сверху возвращается новый (предыдущий) цвет, снизу уходит старый
            document.body.style.setProperty('--top-card-bg', newColor);
            document.body.style.setProperty('--bottom-card-bg', oldColor);
        }

        //На следующем кадре запускаем движение в нужную сторону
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