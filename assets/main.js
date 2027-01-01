// Password for the secret hidden page.
        const SECRET_PASSWORD = "forever";
        // The phrase for entering the website is not written anywhere in this code. It is the key to the photos.
        // Date when the love counter began.
        const LOVE_STARTED = "2026-05-16T00:00:00+02:00";

        // Keep the letters usable when browser storage is unavailable or stale.
        const safeStorage = {
            getItem(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
            setItem(key, value) { try { window.localStorage.setItem(key, value); } catch { /* Session interactions still work. */ } }
        };
        // Our photos are stored scrambled. Only the right phrase can turn them back into pictures.
        const photoVault = (() => {
            const opened = new Map();
            const ready = [];
            let key = null;
            const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
            const decrypt = (secret, data) => crypto.subtle.decrypt({ name: "AES-GCM", iv: data.subarray(0, 12) }, secret, data.subarray(12));
            // A saved copy can be out of date after an update, or the signal can drop: then ask again for a fresh one.
            const collect = async (name) => {
                for (let attempt = 0; ; attempt += 1) {
                    try {
                        const response = await fetch(`assets/locked/${name}.bin`, { cache: attempt ? "reload" : "default" });
                        if (!response.ok) throw new Error(`Photo ${name} is missing`);
                        return await decrypt(key, new Uint8Array(await response.arrayBuffer()));
                    } catch (error) {
                        if (attempt === 3) throw error;
                        await new Promise((resolve) => { window.setTimeout(resolve, attempt * 900); });
                    }
                }
            };
            return {
                async unlock(phrase) {
                    const words = phrase.toLowerCase().replace(/[^a-z]+/g, " ").trim();
                    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(words), "PBKDF2", false, ["deriveKey"]);
                    const secret = await crypto.subtle.deriveKey(
                        { name: "PBKDF2", hash: "SHA-256", salt: fromBase64(PHOTO_LOCK.salt), iterations: PHOTO_LOCK.iterations },
                        material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
                    );
                    try { await decrypt(secret, fromBase64(PHOTO_LOCK.check)); } catch { return false; }
                    key = secret;
                    return true;
                },
                open(name) {
                    // Opened straight from Habib's computer, the page uses the original files beside it.
                    if (window.location.protocol === "file:") return Promise.resolve(`assets/images/us/${name}.webp`);
                    if (!opened.has(name)) {
                        const photo = (async () => {
                            const picture = await collect(name);
                            // Prepared fully before it is shown, so swapping photos never blinks.
                            const image = new Image();
                            image.src = URL.createObjectURL(new Blob([picture], { type: "image/webp" }));
                            await image.decode();
                            ready.push(image);
                            return image.src;
                        })();
                        photo.catch(() => opened.delete(name));
                        opened.set(name, photo);
                    }
                    return opened.get(name);
                }
            };
        })();

        // Small copies first so nothing is ever empty, then sharper ones as she reaches them.
        async function revealPhotos() {
            const sharpen = new IntersectionObserver((entries) => {
                entries.forEach(async ({ isIntersecting, target }) => {
                    if (!isIntersecting) return;
                    sharpen.unobserve(target);
                    const needed = target.clientWidth * window.devicePixelRatio;
                    if (needed < target.naturalWidth * 1.15 || Number(target.getAttribute("width")) <= target.naturalWidth) return;
                    try { target.src = await photoVault.open(target.closest(".us-photo").dataset.key); } catch { /* The small copy stays. */ }
                });
            }, { rootMargin: "500px 0px" });
            const reveal = async (image) => {
                try {
                    image.src = await photoVault.open(image.dataset.locked);
                    await image.decode();
                    if (image.closest(".us-photo")) sharpen.observe(image);
                } catch { /* One missing photo never stops the rest. */ }
            };
            const [first, ...rest] = document.querySelectorAll("img[data-locked]");
            await reveal(first);
            await Promise.all(rest.map(reveal));
            document.querySelectorAll(".swatch-card").forEach((card) => photoVault.open(card.dataset.photo).catch(() => {}));
        }

        function readMemories() {
            try {
                const saved = JSON.parse(safeStorage.getItem("vanessa-secret-memories") || "[]");
                return Array.isArray(saved) ? saved.filter((item) => typeof item === "string").map((item) => item.slice(0, 2000)) : [];
            } catch { return []; }
        }

        // Relationship timeline shown on the page.
        const timelineEntries = [
            { date: "Chapter one", title: "The Day Everything Changed", text: "The moment you became more than a name on a screen and started becoming the person my heart looked for." },
            { date: "First spark", title: "Our First Hello", text: "One conversation quietly became another, and suddenly ordinary days had a reason to feel warmer." },
            { date: "The knowing", title: "When I Knew", text: "Somewhere between missing you and smiling because of you, my heart stopped pretending this was ordinary." },
            { date: "Our promise", title: "When Love Became Serious", text: "Not just sweet words, but patience, loyalty, softness, and the decision to keep choosing each other." },
            { date: "Right now", title: "Every Day Since", text: "Still choosing, still missing, still loving, still building the way back to each other." }
        ];

        // Quiz answers.
        const quizQuestions = [
            {
                question: "What does Habib think about when he can't sleep?",
                answers: ["Vanessa's smile and the future", "Random work emails", "What to eat tomorrow"],
                correct: 0
            },
            {
                question: "What is Habib's favorite thing about you?",
                answers: ["Only your beauty", "The way your heart feels like home", "Your excellent timing"],
                correct: 1
            },
            {
                question: "What does Habib want our future to look like?",
                answers: ["Close, peaceful, loyal, and forever", "Very mysterious", "A calendar full of maybes"],
                correct: 0
            },
            {
                question: "What does Habib do when he misses you?",
                answers: ["Pretends he is totally fine", "Looks forward to seeing you again", "Chooses you even harder"],
                correct: 2
            },
            {
                question: "What does Habib promise Vanessa?",
                answers: ["To always find his way back", "To be dramatic only sometimes", "To stop saying he misses her"],
                correct: 0
            }
        ];

        const reasons = [
            "✦ You make every week feel worth waiting for.",
            "♥ Your name changes my whole mood.",
            "❦ You are gentle in a way the world needs.",
            "◆ You make ordinary days feel chosen.",
            "✧ I trust the way my heart feels around you.",
            "☾ You are beautiful, but your soul is what keeps me.",
            "✦ You make me want to become better.",
            "♥ I can imagine a home inside your laugh.",
            "❦ You are my favorite thought at night.",
            "◆ You make forever feel possible.",
            "✧ You are soft and strong at once.",
            "☾ I miss you like my heart knows your direction.",
            "✦ You make love feel serious and sweet.",
            "♥ Because it is you. Always you."
        ];

        const poems = [
            ["Every week my heart can see", "the life you keep alive in me,", "your name, a candle in the blue,", "my every road returns to you."],
            ["If time becomes a test for two", "I will keep choosing only you,", "through every season, calm or storm,", "your love will always feel like home."],
            ["Vanessa, soft as morning light,", "you live inside my longest night,", "and every star I whisper through", "is just my heart looking for you."]
        ];

        const dateIdeas = [
            "A candlelit dinner where we dress up and make the night feel like a movie.",
            "A future walk at sunset with your hand in mine and nowhere urgent to be.",
            "A movie night where we press play at the same time and pause only to say I miss you.",
            "A little cafe date in a city we have not explored yet, with dessert first.",
            "A quiet night cooking together, laughing at the mess, and calling it perfect."
        ];

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const $ = (selector) => document.querySelector(selector);
        const canvas = $("#particleCanvas");
        const context = canvas.getContext("2d");
        const scrollProgress = $("#scrollProgress");
        const websiteGate = $("#websiteGate");
        const heroTitle = $("#heroTitle");
        const secretLock = $("#secretLock");
        const passwordModal = $("#passwordModal");
        const secretPanel = $("#secretPanel");
        const memoryModal = $("#memoryModal");
        let particles = [];
        let particleFrame = 0;
        let titleTaps = 0;
        let particleColors = { petal: "#925f7c", dust: "#ead3c0" };

        // Petals and dust follow the chosen color mood.
        function readParticleColors() {
            const styles = window.getComputedStyle(document.body);
            particleColors = {
                petal: styles.getPropertyValue("--crimson-soft").trim() || particleColors.petal,
                dust: styles.getPropertyValue("--gold-light").trim() || particleColors.dust
            };
        }

        function resizeCanvas() {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(window.innerWidth * ratio);
            canvas.height = Math.floor(window.innerHeight * ratio);
            canvas.style.width = `${window.innerWidth}px`;
            canvas.style.height = `${window.innerHeight}px`;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        }

        function resetParticles() {
            const count = window.innerWidth < 720 ? 10 : 22;
            particles = Array.from({ length: count }, (_, index) => ({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                size: index % 5 === 0 ? 8 + Math.random() * 8 : 1 + Math.random() * 3,
                speed: index % 5 === 0 ? 0.35 + Math.random() * 0.45 : -0.18 - Math.random() * 0.38,
                drift: -0.35 + Math.random() * 0.7,
                type: index % 5 === 0 ? "petal" : "dust",
                rotation: Math.random() * Math.PI
            }));
        }

        function drawParticles() {
            particleFrame = 0;
            if (document.hidden) return;

            context.clearRect(0, 0, window.innerWidth, window.innerHeight);
            particles.forEach((particle) => {
                particle.x += particle.drift;
                particle.y += particle.speed;
                particle.rotation += 0.01;

                if (particle.type === "dust" && particle.y < -10) {
                    particle.y = window.innerHeight + 10;
                    particle.x = Math.random() * window.innerWidth;
                }
                if (particle.type === "petal" && particle.y > window.innerHeight + 20) {
                    particle.y = -20;
                    particle.x = Math.random() * window.innerWidth;
                }
                if (particle.x < -30) particle.x = window.innerWidth + 30;
                if (particle.x > window.innerWidth + 30) particle.x = -30;

                context.save();
                context.translate(particle.x, particle.y);
                context.rotate(particle.rotation);
                if (particle.type === "petal") {
                    context.globalAlpha = 0.6;
                    context.fillStyle = particleColors.petal;
                    context.beginPath();
                    context.ellipse(0, 0, particle.size * 0.55, particle.size, Math.PI / 4, 0, Math.PI * 2);
                    context.fill();
                } else {
                    context.globalAlpha = 0.85;
                    context.fillStyle = particleColors.dust;
                    context.shadowColor = particleColors.dust;
                    context.shadowBlur = 12;
                    context.beginPath();
                    context.arc(0, 0, particle.size, 0, Math.PI * 2);
                    context.fill();
                }
                context.restore();
            });
            if (!prefersReducedMotion) particleFrame = requestAnimationFrame(drawParticles);
        }

        function startParticles() {
            if (prefersReducedMotion || particleFrame || document.body.classList.contains("gate-locked")) return;
            particleFrame = requestAnimationFrame(drawParticles);
        }

        function stopParticles() {
            if (!particleFrame) return;
            cancelAnimationFrame(particleFrame);
            particleFrame = 0;
            context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }

        function createBurst(x, y, count = 44) {
            if (prefersReducedMotion || document.body.classList.contains("gate-locked")) return;
            count = Math.min(count, window.innerWidth < 700 ? 18 : 36);
            const pieces = ["✦", "◆", "♥", "❦", "•"];
            const styles = window.getComputedStyle(document.body);
            const hues = ["--crimson", "--crimson-soft", "--accent", "--gold-light"].map((name) => styles.getPropertyValue(name).trim()).concat(["#f2a7bb", "#bba7de", "#eab872"]);
            for (let index = 0; index < count; index += 1) {
                const piece = document.createElement("span");
                piece.style.color = hues[index % hues.length];
                piece.style.textShadow = "none";
                const angle = (Math.PI * 2 * index) / count;
                const distance = 80 + Math.random() * 220;
                piece.className = "burst-piece";
                piece.textContent = pieces[index % pieces.length];
                piece.style.left = `${x}px`;
                piece.style.top = `${y}px`;
                piece.style.fontSize = `${11 + Math.random() * 20}px`;
                piece.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
                piece.style.setProperty("--y", `${Math.sin(angle) * distance + 30}px`);
                piece.style.setProperty("--r", `${-260 + Math.random() * 520}deg`);
                document.body.appendChild(piece);
                window.setTimeout(() => piece.remove(), 1500);
            }
        }

        function fullScreenBurst() {
            createBurst(window.innerWidth / 2, window.innerHeight / 2, 120);
            for (let i = 0; i < 8; i += 1) {
                window.setTimeout(() => createBurst(Math.random() * window.innerWidth, Math.random() * window.innerHeight, 34), i * 140);
            }
        }

        function escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, (character) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                "\"": "&quot;",
                "'": "&#039;"
            })[character]);
        }

        function updateCountdown() {
            const elapsed = Math.max(0, Date.now() - new Date(LOVE_STARTED).getTime());
            const parts = [Math.floor(elapsed / 86400000), Math.floor(elapsed / 3600000) % 24, Math.floor(elapsed / 60000) % 60, Math.floor(elapsed / 1000) % 60];
            ["days", "hours", "minutes", "seconds"].forEach((id, index) => {
                document.getElementById(id).textContent = String(parts[index]).padStart(2, "0");
            });
        }

        // Habib's first text says good morning only when it is morning for her.
        function initGreeting() {
            const hour = new Date().getHours();
            if (hour >= 5 && hour < 12) $("#textGreeting").textContent = "Sabaho ya albe";
        }

        function initReveal() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) entry.target.classList.add("is-visible");
                });
            }, { threshold: 0.14 });
            document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
        }

        function initTimeline() {
            const saved = readMemories();
            const entries = timelineEntries.concat(saved.map((text) => ({ date: "Secret memory", title: "A Memory We Added", text })));
            $("#timeline").innerHTML = entries.map((entry) => `
                <article class="timeline-item reveal">
                    <span class="timeline-dot" aria-hidden="true"></span>
                    <div class="timeline-card">
                        <span class="timeline-date">${escapeHTML(entry.date)}</span>
                        <h3>${escapeHTML(entry.title)}</h3>
                        <p>${escapeHTML(entry.text)}</p>
                    </div>
                </article>
            `).join("");
        }

        function initMeter() {
            let current = Math.max(0, Math.min(100, Number(safeStorage.getItem("vanessa-romance-meter")) || 0));
            const update = () => {
                $("#meterFill").style.width = `${current}%`;
                $(".meter-track").setAttribute("aria-valuenow", String(current));
                $("#meterLabel").textContent = `${current}% full of Vanessa.`;
            };
            $("#meterButton").addEventListener("click", (event) => {
                current = Math.min(100, current + 10);
                safeStorage.setItem("vanessa-romance-meter", String(current));
                update();
                createBurst(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2, current === 100 ? 86 : 26);
            });
            update();
        }

        function initForever() {
            $("#foreverButton").addEventListener("click", () => {
                const button = $("#foreverButton");
                button.classList.remove("crack");
                void button.offsetWidth;
                button.classList.add("crack");
                $("#foreverNote").classList.add("show");
                const rect = button.getBoundingClientRect();
                createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 70);
            });
        }

        function initHugs() {
            let hugs = Math.max(0, Number(safeStorage.getItem("vanessa-hug-count")) || 0);
            const hugText = $("#hugText");
            const messages = [
                [100, "100 hugs. At this point, my arms are officially saving your place."],
                [50, "50 hugs. That is a whole little universe of missing you."],
                [10, "10 hugs. Enough to wrap around a hard day and make it softer."],
                [0, "hugs saved for Vanessa."]
            ];
            const update = () => {
                const milestone = messages.find(([count]) => hugs >= count);
                hugText.textContent = hugs === 0 ? "0 hugs saved for Vanessa." : `${hugs} hugs. ${milestone[1]}`;
            };
            $("#hugButton").addEventListener("click", (event) => {
                const button = event.currentTarget;
                hugs += 1;
                safeStorage.setItem("vanessa-hug-count", String(hugs));
                button.classList.add("press");
                window.setTimeout(() => button.classList.remove("press"), 220);
                update();
                createBurst(event.clientX, event.clientY, 28);
            });
            update();
        }

        function initLetter() {
            $("#envelopeButton").addEventListener("click", () => {
                const open = $("#letterPaper").classList.toggle("show");
                $("#letterPaper").hidden = !open;
                $("#envelopeButton").setAttribute("aria-expanded", String(open));
                const rect = $("#envelopeButton").getBoundingClientRect();
                createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 46);
            });
        }

        function initReasons() {
            let index = Math.max(0, Math.min(reasons.length, Math.floor(Number(safeStorage.getItem("vanessa-reason-index"))) || 0));
            const wall = $("#reasonWall");
            const counter = $("#reasonCounter");
            wall.innerHTML = reasons.map((reason, cardIndex) => `
                <button class="reason-card ${cardIndex < index ? "is-flipped" : ""}" type="button" aria-label="Reason ${cardIndex + 1}">
                    <span class="reason-card-inner">
                        <span class="reason-front">${String(cardIndex + 1).padStart(2, "0")}</span>
                        <span class="reason-back">${reason}</span>
                    </span>
                </button>
            `).join("");
            const update = () => {
                counter.textContent = `${Math.min(index, reasons.length)} of ${reasons.length} revealed`;
                $("#reasonButton").disabled = index >= reasons.length;
                $("#reasonButton").textContent = index >= reasons.length ? "Every reason revealed" : "Reveal a reason";
            };
            wall.addEventListener("click", (event) => {
                const card = event.target.closest(".reason-card");
                if (!card) return;
                card.classList.toggle("is-flipped");
                const rect = card.getBoundingClientRect();
                createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
            });
            $("#reasonButton").addEventListener("click", () => {
                const card = wall.children[index];
                if (!card) return;
                card.classList.add("is-flipped");
                const rect = card.getBoundingClientRect();
                createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 32);
                index += 1;
                safeStorage.setItem("vanessa-reason-index", String(index));
                update();
            });
            update();
        }

        function initPoem() {
            $("#poemButton").addEventListener("click", () => {
                const poem = poems[Math.floor(Math.random() * poems.length)];
                const display = $("#poemText");
                display.classList.remove("unfurl");
                display.textContent = "";
                void display.offsetWidth;
                display.classList.add("unfurl");
                poem.forEach((line, index) => {
                    window.setTimeout(() => {
                        display.innerHTML += `${line}${index === poem.length - 1 ? "" : "<br>"}`;
                    }, index * 520);
                });
            });
        }

        function initDateJar() {
            let last = -1;
            $("#dateButton").addEventListener("click", () => {
                let next = Math.floor(Math.random() * dateIdeas.length);
                if (dateIdeas.length > 1) {
                    while (next === last) next = Math.floor(Math.random() * dateIdeas.length);
                }
                last = next;
                $("#dateIdea").textContent = dateIdeas[next];
                $("#dateJar").classList.remove("shimmer");
                void $("#dateJar").offsetWidth;
                $("#dateJar").classList.add("shimmer");
            });
        }

        function initQuiz() {
            let questionIndex = 0;
            let score = 0;
            const questionEl = $("#quizQuestion");
            const optionsEl = $("#quizOptions");
            const messageEl = $("#quizMessage");
            const textEl = $("#quizText");

            function render() {
                textEl.hidden = questionIndex < quizQuestions.length;
                if (questionIndex >= quizQuestions.length) {
                    const perfect = score === quizQuestions.length;
                    questionEl.textContent = perfect ? "You know his heart perfectly 💖" : `You got ${score} of ${quizQuestions.length}. His heart is still completely yours.`;
                    optionsEl.innerHTML = `<button class="gold-button" type="button" id="restartQuiz">Play again</button>`;
                    messageEl.textContent = perfect ? "Special message unlocked: Habib loves being known by you." : "Sweet try. The real answer is always Vanessa.";
                    if (perfect) fullScreenBurst();
                    $("#restartQuiz").addEventListener("click", () => {
                        questionIndex = 0;
                        score = 0;
                        render();
                    });
                    return;
                }
                const current = quizQuestions[questionIndex];
                questionEl.textContent = current.question;
                messageEl.textContent = "";
                optionsEl.innerHTML = current.answers.map((answer, index) => `<button class="gold-button quiz-answer" type="button" data-index="${index}">${answer}</button>`).join("");
            }

            optionsEl.addEventListener("click", (event) => {
                const button = event.target.closest(".quiz-answer");
                if (!button) return;
                if (button.disabled) return;
                const current = quizQuestions[questionIndex];
                const answer = Number(button.dataset.index);
                if (answer === current.correct) {
                    optionsEl.querySelectorAll("button").forEach((option) => { option.disabled = true; });
                    score += 1;
                    messageEl.textContent = "Yes! He really means this 💖";
                    const rect = button.getBoundingClientRect();
                    createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 34);
                    window.setTimeout(() => {
                        questionIndex += 1;
                        render();
                    }, 850);
                } else {
                    messageEl.textContent = "Close... but his heart knows 💛";
                    button.classList.remove("shake");
                    void button.offsetWidth;
                    button.classList.add("shake");
                }
            });
            render();
        }

        function initSecret() {
            heroTitle.addEventListener("click", () => {
                titleTaps += 1;
                if (titleTaps === 5) {
                    secretLock.classList.add("show");
                    createBurst(window.innerWidth - 42, 44, 40);
                }
            });
            secretLock.addEventListener("click", () => {
                passwordModal.classList.add("show");
                passwordModal.setAttribute("aria-hidden", "false");
                $("#passwordInput").value = "";
                $("#passwordError").textContent = "";
                window.setTimeout(() => $("#passwordInput").focus(), 60);
            });
            $("#passwordForm").addEventListener("submit", (event) => {
                event.preventDefault();
                const answer = $("#passwordInput").value.trim().toLowerCase();
                if (answer !== SECRET_PASSWORD.toLowerCase()) {
                    $("#passwordError").textContent = "Not quite. Try the word Habib means forever by.";
                    $("#passwordInput").classList.remove("shake");
                    void $("#passwordInput").offsetWidth;
                    $("#passwordInput").classList.add("shake");
                    return;
                }
                passwordModal.classList.remove("show");
                passwordModal.setAttribute("aria-hidden", "true");
                secretPanel.classList.add("show");
                secretPanel.setAttribute("aria-hidden", "false");
                fullScreenBurst();
            });
            $("#closePassword").addEventListener("click", () => {
                passwordModal.classList.remove("show");
                passwordModal.setAttribute("aria-hidden", "true");
            });
            $("#closeSecret").addEventListener("click", () => {
                secretPanel.classList.remove("show");
                secretPanel.setAttribute("aria-hidden", "true");
            });

            $("#crownButton").addEventListener("click", (event) => {
                $("#finalMessage").classList.add("show");
                fullScreenBurst();
                createBurst(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2, 90);
            });
        }

        function initMemories() {
            $("#memoryFab").addEventListener("click", () => {
                memoryModal.classList.add("show");
                memoryModal.setAttribute("aria-hidden", "false");
            });
            $("#closeMemory").addEventListener("click", () => {
                memoryModal.classList.remove("show");
                memoryModal.setAttribute("aria-hidden", "true");
            });
            $("#memoryForm").addEventListener("submit", (event) => {
                event.preventDefault();
                const input = $("#memoryInput");
                const memories = readMemories();
                if (!input.value.trim()) return;
                memories.push(input.value.trim().slice(0, 2000));
                safeStorage.setItem("vanessa-secret-memories", JSON.stringify(memories));
                input.value = "";
                memoryModal.classList.remove("show");
                memoryModal.setAttribute("aria-hidden", "true");
                initTimeline();
                initReveal();
                createBurst(window.innerWidth / 2, window.innerHeight / 2, 52);
            });
        }

        function initAudio() {
            const toggle = $("#audioToggle");
            let audioContext;
            let master;
            let playing = false;
            let timer;

            function stop() {
                window.clearTimeout(timer);
                if (master && audioContext) master.gain.setTargetAtTime(0, audioContext.currentTime, 0.5);
                toggle.classList.remove("is-playing");
                toggle.setAttribute("aria-pressed", "false");
                playing = false;
            }

            function playTone(frequency, start, duration) {
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                oscillator.type = "sine";
                oscillator.frequency.value = frequency;
                gain.gain.setValueAtTime(0, start);
                gain.gain.linearRampToValueAtTime(0.034, start + 0.7);
                gain.gain.setTargetAtTime(0, start + duration - 0.8, 0.45);
                oscillator.connect(gain);
                gain.connect(master);
                oscillator.start(start);
                oscillator.stop(start + duration);
            }

            function chord() {
                if (!playing) return;
                const now = audioContext.currentTime;
                const chords = [[261.63, 329.63, 392], [220, 329.63, 440], [246.94, 293.66, 392], [196, 261.63, 329.63]];
                chords[Math.floor(Math.random() * chords.length)].forEach((note, index) => playTone(index === 0 ? note / 2 : note, now + index * 0.05, 5.5));
                timer = window.setTimeout(chord, 5200);
            }

            toggle.addEventListener("click", async () => {
                if (playing) {
                    stop();
                    return;
                }
                audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
                await audioContext.resume();
                master = master || audioContext.createGain();
                master.gain.value = 0;
                master.connect(audioContext.destination);
                master.gain.setTargetAtTime(0.55, audioContext.currentTime, 0.8);
                playing = true;
                toggle.classList.add("is-playing");
                toggle.setAttribute("aria-pressed", "true");
                chord();
            });
        }

        function initScroll() {
            const update = () => {
                const max = document.documentElement.scrollHeight - window.innerHeight;
                scrollProgress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
                document.body.classList.toggle("past-hero", window.scrollY > window.innerHeight * 0.72);
            };
            window.addEventListener("scroll", update, { passive: true });
            update();
        }

        function initWebsiteGate() {
            const input = $("#websiteGateInput");
            const error = $("#websiteGateError");
            const unlock = () => {
                document.body.classList.remove("gate-locked");
                document.body.classList.add("gate-unlocked");
                websiteGate.setAttribute("aria-hidden", "true");
                websiteGate.inert = true;
                $(".site").inert = false;
                $("#mainContent").focus({ preventScroll: true });
                startParticles();
                playIntro();
                revealPhotos();
            };
            // Once it has worked on her phone, the phrase is waiting for her next time.
            input.value = safeStorage.getItem("vanessa-our-phrase") || "";

            $("#websiteGateForm").addEventListener("submit", async (event) => {
                event.preventDefault();
                const button = event.submitter || $("#websiteGateForm button");
                if (button.disabled) return;
                button.disabled = true;
                error.textContent = "Opening…";
                let open = false;
                try {
                    open = await photoVault.unlock(input.value);
                    error.textContent = open ? "" : "Not quite, my love. Try our little phrase again.";
                } catch {
                    error.textContent = "This browser could not open the lock. Please try Safari or Chrome.";
                }
                button.disabled = false;
                if (!open) {
                    input.classList.remove("shake");
                    void input.offsetWidth;
                    input.classList.add("shake");
                    return;
                }
                safeStorage.setItem("vanessa-our-phrase", input.value.trim());
                // Her own words become the line in the Arabic section, so the phrase never sits in this code.
                $("#ourPhrase").textContent = input.value.trim().toLowerCase();
                unlock();
            });

            window.setTimeout(() => input.focus(), 900);
        }

        function initOpenWhen() {
            const note = $("#openWhenNote");
            const cards = Array.from(document.querySelectorAll(".open-card"));
            const photos = Array.from(document.querySelectorAll(".open-when-photo"));
            if (!note || !cards.length) return;

            cards.forEach((card, cardIndex) => {
                card.addEventListener("click", () => {
                    photos.forEach((photo, photoIndex) => { photo.hidden = photoIndex !== cardIndex; });
                    cards.forEach((item) => {
                        item.classList.toggle("active", item === card);
                        item.setAttribute("aria-pressed", String(item === card));
                    });
                    note.textContent = card.dataset.note || "";
                    const rect = card.getBoundingClientRect();
                    createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
                });
            });
        }

        function initFinale() {
            const finale = $("#foreverRoom");
            const button = $("#finaleButton");
            if (!finale || !button) return;

            button.addEventListener("click", () => {
                finale.classList.add("glowing");
                finale.classList.add("promise-open");
                createBurst(window.innerWidth / 2, window.innerHeight / 2, 70);
                button.setAttribute("aria-expanded", "true");
                window.setTimeout(() => finale.classList.remove("glowing"), 4200);
            });
        }

        function initColorMoods() {
            const moods = {
                rose: { label: "Rose garden", color: "#fbf4f5" },
                moonlight: { label: "Blue hour", color: "#f2f3fb" },
                sage: { label: "Sunday morning", color: "#f3f5ee" },
                golden: { label: "Golden hour", color: "#fbf1e6" },
                midnight: { label: "Midnight", color: "#16121d" }
            };
            const buttons = Array.from(document.querySelectorAll(".mood-swatch"));
            function chooseMood(value) {
                const mood = Object.hasOwn(moods, value) ? value : "rose";
                document.body.dataset.mood = mood;
                $("#moodLabel").textContent = moods[mood].label;
                document.querySelector('meta[name="theme-color"]').content = moods[mood].color;
                buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mood === mood)));
                safeStorage.setItem("vanessa-color-mood", mood);
                readParticleColors();
                document.dispatchEvent(new CustomEvent("vanessa-mood", { detail: mood }));
            }
            chooseMood(safeStorage.getItem("vanessa-color-mood"));
            buttons.forEach((button) => button.addEventListener("click", () => chooseMood(button.dataset.mood)));
        }

        function initDailyNotes() {
            const notes = [
                { id: "ordinary", text: "You don't have to do anything extraordinary today to be extraordinary to me. You already are, just by being you." },
                { id: "little-things", text: "If you ever wonder whether I notice the little things about you: I do. The way you care. The way you try. All the beautiful things you don't make a fuss about." },
                { id: "next-to-you", text: "My favourite plan is still the simplest one: being next to you, doing absolutely nothing, and somehow having everything." },
                { id: "gentle-day", text: "I hope today is gentle with you. And if it isn't, I hope you remember there is someone who would listen to every single word of it." },
                { id: "small-joy", text: "I hope something small makes you smile today. A good song. A little sunshine. This note. I wish I could be there to see it." },
                { id: "home", text: "You have changed the way I think about home. It used to be a place. Now, more and more, it sounds like your voice." },
                { id: "all-versions", text: "The sleepy you, the excited you, the quiet you, the you who has had a long day. I don't have a favourite version. I just love that they're all you." },
                { id: "ordinary-future", text: "When I imagine our future, it's the ordinary bits that make me happiest. Your mug next to mine. A shared umbrella. Another evening we don't have to say goodbye." },
                { id: "proud", text: "I'm proud of the things you keep trying, even when nobody sees the effort. Especially then. I hope you give yourself a little credit today." },
                { id: "notification", text: "Somewhere between our first conversations and now, your name became the notification I always hope to see." },
                { id: "no-perfect-words", text: "I won't always find the perfect words. But underneath all of them, I mean the same thing: you matter to me, and I'm so glad it's you." },
                { id: "slowly", text: "There is no rush to become anyone else. I love getting to know you slowly, in all the little ways a person keeps unfolding." },
                { id: "distance", text: "I wish there were fewer miles between this note and your hand. Until then, let these words be a little something to hold onto." },
                { id: "again", text: "If I could go back to the moment before I knew you, with everything I know now, I would still hope the next person I met was you." },
                { id: "safe-place", text: "You don't need to have an interesting story to tell me. Tell me what you had for lunch. Tell me you're tired. I just like having you in my day." },
                { id: "choose-you", text: "Out of all the grand things I could wish for, I keep coming back to this: more time with you. More ordinary, beautiful, unhurried time." },
                { id: "laughter", text: "I want more of the moments where we start laughing and can't quite remember why. The kind that make the whole day feel lighter afterward." },
                { id: "enough", text: "Here is your small reminder: you are allowed to have a quiet day. You are loved in the middle of the ordinary, too." },
                { id: "song", text: "There are songs I can't hear without thinking of you now. I like that you've quietly made a home in the things I love." },
                { id: "tomorrow", text: "Whatever today becomes, there is one thing I already know about tomorrow: I'll be glad you're in my life." }
            ];
            const byId = new Map(notes.map((note) => [note.id, note]));
            let saved;
            try {
                const stored = JSON.parse(safeStorage.getItem("vanessa-kept-notes") || "[]");
                saved = new Set(Array.isArray(stored) ? stored.filter((id) => byId.has(id)) : []);
            } catch { saved = new Set(); }
            let dayKey = "";
            let noteIndex = 0;
            const saveButton = $("#saveDailyNote");
            function updateSaveButton() {
                const kept = saved.has(notes[noteIndex].id);
                saveButton.setAttribute("aria-pressed", String(kept));
                saveButton.textContent = kept ? "♥ Kept close" : "♡ Keep this note";
            }
            function renderCollection() {
                $("#keptNotesCount").textContent = String(saved.size);
                $("#keptNotesEmpty").hidden = saved.size > 0;
                const list = $("#keptNotesList");
                list.replaceChildren();
                saved.forEach((id) => {
                    const item = document.createElement("li");
                    const text = document.createElement("span");
                    text.textContent = byId.get(id).text;
                    const remove = document.createElement("button");
                    remove.type = "button";
                    remove.textContent = "×";
                    remove.setAttribute("aria-label", "Remove this saved note: " + byId.get(id).text.slice(0, 45) + "…");
                    remove.addEventListener("click", () => {
                        saved.delete(id);
                        persistCollection();
                        $("#keptNotes").querySelector("summary").focus();
                    });
                    item.append(text, remove);
                    list.appendChild(item);
                });
                updateSaveButton();
            }
            function persistCollection() {
                const value = JSON.stringify(Array.from(saved));
                safeStorage.setItem("vanessa-kept-notes", value);
                renderCollection();
                $("#noteFeedback").textContent = safeStorage.getItem("vanessa-kept-notes") === value
                    ? (saved.size ? "A little piece of love, kept for another day." : "There is always another little thought waiting for you.")
                    : "Kept for this visit. This browser couldn't save the change for later.";
            }
            function renderNote() {
                $("#dailyNoteText").textContent = notes[noteIndex].text;
                updateSaveButton();
            }
            function refreshDay() {
                const now = new Date();
                const nextKey = [now.getFullYear(), now.getMonth(), now.getDate()].join("-");
                if (nextKey === dayKey) return;
                dayKey = nextKey;
                const ordinal = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
                noteIndex = ((ordinal % notes.length) + notes.length) % notes.length;
                $("#dailyDate").textContent = now.toLocaleDateString("en-GB", { weekday: "long", month: "long", day: "numeric" });
                renderNote();
            }
            $("#dailyNoteOpen").addEventListener("click", () => {
                const button = $("#dailyNoteOpen");
                const open = button.getAttribute("aria-expanded") !== "true";
                button.setAttribute("aria-expanded", String(open));
                $("#dailyNoteContent").hidden = !open;
                $("#dailyNotePaper").classList.toggle("is-open", open);
                button.querySelector("small").textContent = open ? "Fold this little thought away ↗" : "Unfold your note ↗";
            });
            saveButton.addEventListener("click", () => {
                const id = notes[noteIndex].id;
                if (saved.has(id)) saved.delete(id);
                else saved.add(id);
                persistCollection();
            });
            $("#nextDailyNote").addEventListener("click", () => {
                noteIndex = (noteIndex + 1) % notes.length;
                renderNote();
                $("#noteFeedback").textContent = "Another little thought, just for you.";
            });
            document.addEventListener("visibilitychange", () => {
                if (!document.hidden) refreshDay();
            });
            refreshDay();
            renderCollection();
        }

        function initSomedayPostcards() {
            const tabs = Array.from(document.querySelectorAll("[data-postcard]"));
            function selectTab(tab, focus = false) {
                tabs.forEach((item) => {
                    const selected = item === tab;
                    item.setAttribute("aria-selected", String(selected));
                    item.tabIndex = selected ? 0 : -1;
                    document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
                });
                if (focus) tab.focus();
            }
            tabs.forEach((tab, index) => {
                tab.addEventListener("click", () => selectTab(tab));
                tab.addEventListener("keydown", (event) => {
                    let next;
                    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
                    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
                    else if (event.key === "Home") next = 0;
                    else if (event.key === "End") next = tabs.length - 1;
                    else return;
                    event.preventDefault();
                    selectTab(tabs[next], true);
                });
            });
        }

        // A short curtain of words right after the gate opens.
        function playIntro() {
            const curtain = $("#introCurtain");
            if (!curtain || prefersReducedMotion) return;
            let closing = false;
            let timer = 0;
            const close = () => {
                if (closing) return;
                closing = true;
                window.clearTimeout(timer);
                curtain.classList.add("is-leaving");
                window.setTimeout(() => {
                    curtain.hidden = true;
                    curtain.classList.remove("is-playing", "is-leaving");
                    $("#mainContent").focus({ preventScroll: true });
                }, 900);
            };
            curtain.hidden = false;
            requestAnimationFrame(() => curtain.classList.add("is-playing"));
            timer = window.setTimeout(close, 6400);
            curtain.addEventListener("click", close, { once: true });
            window.setTimeout(() => $("#introSkip").focus({ preventScroll: true }), 80);
        }

        function initLoveLanguages() {
            const word = $("#loveLangWord");
            const name = $("#loveLangName");
            if (!word || !name || prefersReducedMotion) return;
            const languages = [
                ["I love you", "in English", "en"],
                ["Je t'aime", "in French", "fr"],
                ["بحبك", "in Arabic", "ar"],
                ["Ti amo", "in Italian", "it"],
                ["Te quiero", "in Spanish", "es"],
                ["Ich liebe dich", "in German", "de"],
                ["Eu te amo", "in Portuguese", "pt"],
                ["Σ' αγαπώ", "in Greek", "el"],
                ["Seni seviyorum", "in Turkish", "tr"],
                ["愛してる", "in Japanese", "ja"],
                ["사랑해", "in Korean", "ko"],
                ["Bhebbik ya albi", "in the language of my heart", "ar-Latn"]
            ];
            let index = 0;
            window.setInterval(() => {
                if (document.hidden) return;
                word.parentElement.classList.add("is-changing");
                window.setTimeout(() => {
                    index = (index + 1) % languages.length;
                    const [text, label, lang] = languages[index];
                    word.textContent = text;
                    word.lang = lang;
                    word.dir = lang === "ar" ? "rtl" : "ltr";
                    name.textContent = label;
                    word.parentElement.classList.remove("is-changing");
                }, 420);
            }, 2900);
        }

        // Opens the native share sheet on phones, or WhatsApp everywhere else.
        async function sendToHabib(text) {
            if (navigator.share) {
                try {
                    await navigator.share({ text });
                    return true;
                } catch (error) {
                    if (error && error.name === "AbortError") return false;
                }
            }
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
            return true;
        }

        function initCoupons() {
            const book = $("#couponBook");
            if (!book) return;
            const coupons = [
                { id: "hug", icon: "∞", title: "One very long hug", fine: "Minimum duration: until you say stop. Valid at any door, any station, any airport." },
                { id: "your-pick", icon: "✦", title: "Your pick, no debate", fine: "Restaurant, film, playlist. You choose, I agree, and I pretend it was my idea too." },
                { id: "breakfast", icon: "☾", title: "Breakfast, made by me", fine: "Served slowly, on a lazy morning, with coffee exactly the way you like it." },
                { id: "listening", icon: "❝", title: "A whole evening of listening", fine: "Phone face down. Tell me everything, from the big things to the tiny ones." },
                { id: "dance", icon: "♪", title: "One dance, anywhere", fine: "Kitchen, street, empty car park. Music optional. Bad dancing guaranteed." },
                { id: "win", icon: "♛", title: "Win any argument, instantly", fine: "Use wisely. Valid even when you are wrong. Especially then." }
            ];
            let revealed;
            let redeemed;
            try {
                const storedRevealed = JSON.parse(safeStorage.getItem("vanessa-coupons-revealed") || "[]");
                revealed = new Set(Array.isArray(storedRevealed) ? storedRevealed : []);
                const storedRedeemed = JSON.parse(safeStorage.getItem("vanessa-coupons-redeemed") || "{}");
                redeemed = storedRedeemed && typeof storedRedeemed === "object" ? storedRedeemed : {};
            } catch { revealed = new Set(); redeemed = {}; }
            const feedback = $("#couponFeedback");

            coupons.forEach((coupon, index) => {
                const card = document.createElement("article");
                card.className = "coupon" + (revealed.has(coupon.id) ? " is-revealed" : "");
                card.innerHTML = `
                    <div class="coupon-stub" aria-hidden="true"><span>No. ${String(index + 1).padStart(2, "0")}</span><span>H ♡ V</span></div>
                    <div class="coupon-body">
                        <div class="coupon-prize">
                            <span class="coupon-icon" aria-hidden="true">${coupon.icon}</span>
                            <h3>${escapeHTML(coupon.title)}</h3>
                            <p>${escapeHTML(coupon.fine)}</p>
                            <button class="coupon-redeem" type="button"></button>
                        </div>
                        <canvas class="coupon-foil" aria-hidden="true"></canvas>
                        <button class="coupon-reveal visually-hidden" type="button">Reveal love coupon ${index + 1}</button>
                    </div>`;
                book.appendChild(card);

                const body = card.querySelector(".coupon-body");
                const foil = card.querySelector(".coupon-foil");
                const paint = foil.getContext("2d");
                const redeemButton = card.querySelector(".coupon-redeem");
                let scratching = false;
                let last = null;
                let strokes = 0;
                let paintedWidth = 0;

                const updateRedeem = () => {
                    const when = redeemed[coupon.id];
                    redeemButton.textContent = when
                        ? `Redeemed ${new Date(when).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · use again ↗`
                        : "Redeem with Habib ↗";
                    card.classList.toggle("is-redeemed", Boolean(when));
                };

                const drawFoil = () => {
                    const width = body.offsetWidth;
                    const height = body.offsetHeight;
                    if (!width || !height || card.classList.contains("is-revealed")) return;
                    paintedWidth = width;
                    const ratio = Math.min(window.devicePixelRatio || 1, 2);
                    foil.width = Math.floor(width * ratio);
                    foil.height = Math.floor(height * ratio);
                    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
                    paint.globalCompositeOperation = "source-over";
                    const styles = window.getComputedStyle(document.body);
                    const tone = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
                    const gradient = paint.createLinearGradient(0, 0, width, height);
                    gradient.addColorStop(0, tone("--crimson-soft", "#925f7c"));
                    gradient.addColorStop(0.55, tone("--crimson", "#6c3d5c"));
                    gradient.addColorStop(1, tone("--crimson-hover", "#512b47"));
                    paint.fillStyle = gradient;
                    paint.fillRect(0, 0, width, height);
                    paint.fillStyle = tone("--gold-light", "#ead3c0");
                    paint.globalAlpha = 0.16;
                    paint.font = "14px Georgia, serif";
                    for (let y = 18; y < height; y += 26) {
                        for (let x = (y / 26) % 2 ? 6 : 19; x < width; x += 26) paint.fillText("♥", x, y);
                    }
                    paint.globalAlpha = 1;
                    paint.textAlign = "center";
                    paint.fillStyle = tone("--paper", "#fbf4f5");
                    paint.font = "italic 600 26px 'Cormorant Garamond', Georgia, serif";
                    paint.fillText("Scratch me", width / 2, height / 2);
                    paint.font = "600 10px Raleway, system-ui, sans-serif";
                    paint.fillText("✦  WITH YOUR FINGER  ✦", width / 2, height / 2 + 24);
                };

                const reveal = () => {
                    if (card.classList.contains("is-revealed")) return;
                    card.classList.add("is-revealed");
                    revealed.add(coupon.id);
                    safeStorage.setItem("vanessa-coupons-revealed", JSON.stringify(Array.from(revealed)));
                    const rect = body.getBoundingClientRect();
                    createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 30);
                    feedback.textContent = `You found “${coupon.title}”. Redeem it whenever you like.`;
                };

                const clearedShare = () => {
                    const { data } = paint.getImageData(0, 0, foil.width, foil.height);
                    let clear = 0;
                    let total = 0;
                    for (let i = 3; i < data.length; i += 64) {
                        total += 1;
                        if (data[i] < 40) clear += 1;
                    }
                    return total ? clear / total : 0;
                };

                const scratchTo = (event) => {
                    const rect = foil.getBoundingClientRect();
                    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
                    paint.globalCompositeOperation = "destination-out";
                    paint.lineCap = "round";
                    paint.lineWidth = 38;
                    paint.beginPath();
                    paint.moveTo((last || point).x, (last || point).y);
                    paint.lineTo(point.x, point.y);
                    paint.stroke();
                    last = point;
                    strokes += 1;
                    if (strokes % 8 === 0 && clearedShare() > 0.48) reveal();
                };

                foil.addEventListener("pointerdown", (event) => {
                    scratching = true;
                    last = null;
                    try { foil.setPointerCapture(event.pointerId); } catch { /* Scratching still follows the pointer. */ }
                    scratchTo(event);
                });
                foil.addEventListener("pointermove", (event) => { if (scratching) scratchTo(event); });
                ["pointerup", "pointercancel"].forEach((type) => foil.addEventListener(type, () => {
                    scratching = false;
                    last = null;
                    if (clearedShare() > 0.48) reveal();
                }));
                card.querySelector(".coupon-reveal").addEventListener("click", () => {
                    reveal();
                    redeemButton.focus();
                });
                redeemButton.addEventListener("click", async () => {
                    const sent = await sendToHabib(`Habib, I am redeeming my love coupon: “${coupon.title}” 💌\n${coupon.fine}`);
                    if (!sent) return;
                    redeemed[coupon.id] = Date.now();
                    safeStorage.setItem("vanessa-coupons-redeemed", JSON.stringify(redeemed));
                    updateRedeem();
                    feedback.textContent = "Coupon sent. Consider it already honoured.";
                });

                new ResizeObserver(() => {
                    if (body.offsetWidth !== paintedWidth) drawFoil();
                }).observe(body);
                document.addEventListener("vanessa-mood", drawFoil);
                if (document.fonts) document.fonts.ready.then(drawFoil);
                updateRedeem();
            });
        }

        function initWriteBack() {
            const form = $("#writeBackForm");
            if (!form) return;
            const input = $("#writeBackInput");
            const count = $("#writeBackCount");
            const feedback = $("#writeBackFeedback");
            const updateCount = () => {
                count.textContent = input.value.length
                    ? `${input.value.length} / 1500 · saved as you write`
                    : "Your draft stays here until you send it.";
            };
            input.value = (safeStorage.getItem("vanessa-letter-draft") || "").slice(0, 1500);
            updateCount();
            input.addEventListener("input", () => {
                safeStorage.setItem("vanessa-letter-draft", input.value);
                updateCount();
            });
            form.querySelectorAll("[data-prompt]").forEach((chip) => {
                chip.addEventListener("click", () => {
                    const prompt = chip.dataset.prompt;
                    input.value = input.value.trim() ? `${input.value.trimEnd()}\n\n${prompt}` : prompt;
                    safeStorage.setItem("vanessa-letter-draft", input.value);
                    updateCount();
                    input.focus();
                    input.setSelectionRange(input.value.length, input.value.length);
                });
            });
            form.addEventListener("submit", async (event) => {
                event.preventDefault();
                const words = input.value.trim();
                if (!words) {
                    feedback.textContent = "Write a few words first, my love. Even one is enough.";
                    input.focus();
                    return;
                }
                const sent = await sendToHabib(`Dear Habib,\n\n${words}\n\n— Vanessa ♡`);
                if (!sent) return;
                feedback.textContent = "Sent with love. I am going to read this more than once.";
                const rect = form.getBoundingClientRect();
                createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 40);
            });
        }

        // Each chapter tints the whole page in its own colour as she reaches it.
        function initChapterWashes() {
            const marks = Array.from(document.querySelectorAll(".chapter-mark[data-tint]"));
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) document.body.style.setProperty("--chapter-tint", entry.target.dataset.tint);
                });
            }, { rootMargin: "0px 0px -55% 0px" });
            marks.forEach((mark) => observer.observe(mark));
            const top = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting) document.body.style.removeProperty("--chapter-tint");
            });
            top.observe($("#top"));
        }

        function initColorsOfYou() {
            const flood = $("#colorFlood");
            let opener = null;
            const close = () => {
                if (flood.hidden) return;
                flood.classList.remove("is-open");
                window.setTimeout(() => { flood.hidden = true; }, 520);
                if (opener) opener.focus({ preventScroll: true });
            };
            document.querySelectorAll(".swatch-card").forEach((card) => {
                card.style.setProperty("--swatch", card.dataset.color);
                card.addEventListener("click", (event) => {
                    opener = card;
                    const rect = card.getBoundingClientRect();
                    const x = Math.min(window.innerWidth, Math.max(0, event.clientX || rect.left + rect.width / 2));
                    const y = Math.min(window.innerHeight, Math.max(0, event.clientY || rect.top + rect.height / 2));
                    flood.style.setProperty("--flood", card.dataset.color);
                    flood.style.setProperty("--flood-ink", card.dataset.ink);
                    flood.style.setProperty("--flood-x", `${x}px`);
                    flood.style.setProperty("--flood-y", `${y}px`);
                    const floodPhoto = $("#colorFloodPhoto");
                    floodPhoto.removeAttribute("src");
                    photoVault.open(card.dataset.photo).then((photo) => { if (opener === card) floodPhoto.src = photo; }).catch(() => {});
                    $("#colorFloodOf").textContent = card.dataset.of;
                    $("#colorFloodName").textContent = card.dataset.name;
                    $("#colorFloodLine").textContent = card.dataset.line;
                    flood.hidden = false;
                    requestAnimationFrame(() => requestAnimationFrame(() => flood.classList.add("is-open")));
                    window.setTimeout(() => $("#colorFloodClose").focus({ preventScroll: true }), 400);
                });
            });
            flood.addEventListener("click", close);
            document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
        }

        // Every photo on the page, in order, as one full-screen album.
        function initAlbum() {
            const album = $("#album");
            const image = $("#albumImage");
            const stage = $("#albumStage");
            const photos = Array.from(document.querySelectorAll(".us-photo"));
            if (!album || !photos.length || typeof album.showModal !== "function") return;
            let index = 0;
            let startX = 0;
            let startY = 0;

            const show = (next) => {
                index = (next + photos.length) % photos.length;
                const button = photos[index];
                const small = button.querySelector("img");
                image.classList.remove("is-in");
                void image.offsetWidth;
                const shown = index;
                if (small.src) image.src = small.src; else image.removeAttribute("src");
                photoVault.open(button.dataset.key).then((photo) => {
                    if (index === shown) image.src = photo;
                    if (!small.src) small.src = photo;
                }).catch(() => {});
                image.width = small.getAttribute("width");
                image.height = small.getAttribute("height");
                image.alt = small.alt;
                image.classList.add("is-in");
                $("#albumGlow").style.backgroundImage = small.src ? `url("${small.src}")` : "none";
                const caption = $("#albumCaption");
                caption.textContent = button.dataset.caption;
                caption.lang = button.closest("[lang]").lang;
                caption.dir = caption.lang === "ar" ? "rtl" : "ltr";
                $("#albumCount").textContent = `${index + 1} of ${photos.length}`;
                [index + 1, index - 1].forEach((near) => {
                    photoVault.open(photos[(near + photos.length) % photos.length].dataset.key).catch(() => {});
                });
            };
            const open = (next) => {
                show(next);
                album.showModal();
                document.documentElement.classList.add("album-open");
            };

            photos.forEach((button, photoIndex) => {
                button.setAttribute("aria-label", `Open photo: ${button.querySelector("img").alt}`);
                button.addEventListener("click", () => open(photoIndex));
            });
            $("#openAlbum").addEventListener("click", () => open(0));
            $("#albumPrev").addEventListener("click", () => show(index - 1));
            $("#albumNext").addEventListener("click", () => show(index + 1));
            $("#albumClose").addEventListener("click", () => album.close());
            album.addEventListener("close", () => document.documentElement.classList.remove("album-open"));
            album.addEventListener("click", (event) => {
                if (event.target === album || event.target === stage) album.close();
            });
            album.addEventListener("keydown", (event) => {
                if (event.key === "ArrowLeft") show(index - 1);
                if (event.key === "ArrowRight") show(index + 1);
            });
            stage.addEventListener("touchstart", (event) => {
                startX = event.touches[0].clientX;
                startY = event.touches[0].clientY;
            }, { passive: true });
            stage.addEventListener("touchend", (event) => {
                const moveX = event.changedTouches[0].clientX - startX;
                const moveY = event.changedTouches[0].clientY - startY;
                if (Math.abs(moveX) > 45 && Math.abs(moveX) > Math.abs(moveY)) show(index + (moveX < 0 ? 1 : -1));
            }, { passive: true });
        }

        function initBouquet() {
            const layer = $("#bouquetFlowers");
            if (!layer) return;
            const flowers = {
                rose: { meaning: "Red rose: I love you, simply and completely.", colors: ["#c8364f", "#a8213b"] },
                tulip: { meaning: "Tulip: perfect love, the kind that still feels new.", colors: ["#f07a8f", "#e2566f"] },
                daisy: { meaning: "Daisy: loyal love. I am not going anywhere.", colors: ["#fffaf0", "#f2c14e"] },
                lavender: { meaning: "Lavender: devotion, and calm whenever you are near.", colors: ["#9b84d6", "#7d66c0"] },
                peony: { meaning: "Peony: a happy life together, for many, many years.", colors: ["#f5b5c6", "#ec8fa8"] },
                sunflower: { meaning: "Sunflower: wherever you are, I will turn toward you.", colors: ["#f2c14e", "#7a4a1f"] }
            };
            const slots = [[150, 78], [104, 100], [196, 100], [128, 140], [174, 140], [70, 144], [230, 144], [150, 118], [96, 182], [204, 182]].slice(0, 9);
            let bouquet;
            try {
                const stored = JSON.parse(safeStorage.getItem("vanessa-bouquet") || "[]");
                bouquet = Array.isArray(stored) ? stored.filter((type) => Object.hasOwn(flowers, type)).slice(0, slots.length) : [];
            } catch { bouquet = []; }

            const head = (type) => {
                const [main, second] = flowers[type].colors;
                if (type === "rose") return `<circle r="17" fill="${second}"/><circle r="13" fill="${main}"/><path d="M-7 -2a7 7 0 1 1 9 7a4 4 0 1 1-4-6" fill="none" stroke="${second}" stroke-width="2"/>`;
                if (type === "tulip") return `<path d="M-14 -4C-14 12 -6 18 0 18S14 12 14 -4L7 4 0 -12 -7 4Z" fill="${main}"/><path d="M0 -12 -7 4 0 18 7 4Z" fill="${second}"/>`;
                if (type === "daisy") return Array.from({ length: 10 }, (_, i) => `<ellipse rx="5" ry="15" fill="${main}" stroke="#e8dccb" stroke-width=".6" transform="rotate(${i * 36}) translate(0 -11)"/>`).join("") + `<circle r="7" fill="${second}"/>`;
                if (type === "lavender") return Array.from({ length: 7 }, (_, i) => `<ellipse cx="${i % 2 ? 4 : -4}" cy="${-i * 7 + 18}" rx="4.5" ry="6" fill="${i % 2 ? main : second}"/>`).join("");
                if (type === "peony") return `<circle r="21" fill="${second}"/><circle cx="-7" cy="-4" r="12" fill="${main}"/><circle cx="7" cy="-4" r="12" fill="${main}"/><circle cy="6" r="12" fill="${main}"/><circle r="7" fill="#fbd6df"/>`;
                return Array.from({ length: 14 }, (_, i) => `<ellipse rx="4.5" ry="13" fill="${main}" transform="rotate(${i * 25.7}) translate(0 -15)"/>`).join("") + `<circle r="11" fill="${second}"/><circle r="6" fill="#5a3416"/>`;
            };

            const render = (animateLast = false) => {
                layer.innerHTML = bouquet.map((type, index) => {
                    const [x, y] = slots[index];
                    const baseX = 150 + (x - 150) * 0.25;
                    const tilt = (x - 150) / 6;
                    const fresh = animateLast && index === bouquet.length - 1 ? " is-new" : "";
                    return `<g class="bloom${fresh}" style="--d:${(index % 4) * -1.3}s">
                        <path class="stem" d="M${baseX} 250 Q${(baseX + x) / 2 + tilt} ${(250 + y) / 2} ${x} ${y}" />
                        <path class="leaf" d="M${(baseX + x) / 2} ${(250 + y) / 2 + 20} q${tilt > 0 ? 16 : -16} -4 ${tilt > 0 ? 20 : -20} -16 q${tilt > 0 ? -14 : 14} 0 ${tilt > 0 ? -20 : 20} 16Z" />
                        <g class="bloom-head" transform="translate(${x} ${y}) rotate(${tilt})"><g class="bloom-inner">${head(type)}</g></g>
                    </g>`;
                }).join("");
                $("#bouquetCount").textContent = bouquet.length >= slots.length ? "A full bouquet. Just like my heart." : `${bouquet.length} of ${slots.length} flowers`;
                safeStorage.setItem("vanessa-bouquet", JSON.stringify(bouquet));
            };

            document.querySelectorAll("[data-flower]").forEach((button) => {
                button.addEventListener("click", () => {
                    const type = button.dataset.flower;
                    $("#flowerMeaning").textContent = flowers[type].meaning;
                    if (bouquet.length >= slots.length) {
                        $("#flowerMeaning").textContent = "Your vase is full. Send it, or start a new one.";
                        return;
                    }
                    bouquet.push(type);
                    render(true);
                    const rect = $("#bouquetSvg").getBoundingClientRect();
                    const [x, y] = slots[bouquet.length - 1];
                    createBurst(rect.left + (x / 300) * rect.width, rect.top + (y / 360) * rect.height, 10);
                });
            });
            $("#clearBouquet").addEventListener("click", () => {
                bouquet = [];
                render();
                $("#flowerMeaning").textContent = "An empty vase, waiting for you.";
            });
            $("#sendBouquet").addEventListener("click", async () => {
                if (!bouquet.length) {
                    $("#flowerMeaning").textContent = "Pick a flower or two first, my love.";
                    return;
                }
                const counts = bouquet.reduce((all, type) => ({ ...all, [type]: (all[type] || 0) + 1 }), {});
                const list = Object.entries(counts).map(([type, count]) => `${count} ${type}${count > 1 ? "s" : ""}`).join(", ");
                const sent = await sendToHabib(`Habib, I made you a bouquet 💐 ${list}. Now you owe me the real one.`);
                if (sent) $("#flowerMeaning").textContent = "Sent. Now I owe you the real thing.";
            });
            render();
        }

        // A trail of tiny sparkles follows her finger or cursor.
        function initSparkleTrail() {
            if (prefersReducedMotion) return;
            const hues = ["#f2a7bb", "#eab872", "#bba7de", "#9fd0c4", "#da9a86"];
            let last = 0;
            let hue = 0;
            const spawn = (x, y) => {
                const now = performance.now();
                if (now - last < 45 || document.body.classList.contains("gate-locked")) return;
                last = now;
                const spark = document.createElement("span");
                spark.className = "trail-spark";
                spark.textContent = hue % 3 ? "✦" : "♥";
                spark.style.left = `${x}px`;
                spark.style.top = `${y}px`;
                spark.style.color = hues[hue % hues.length];
                spark.style.setProperty("--drift", `${-14 + Math.random() * 28}px`);
                hue += 1;
                document.body.appendChild(spark);
                window.setTimeout(() => spark.remove(), 900);
            };
            document.addEventListener("pointermove", (event) => {
                if (event.pointerType === "mouse") spawn(event.clientX, event.clientY);
            }, { passive: true });
            document.addEventListener("touchmove", (event) => {
                const touch = event.touches[0];
                if (touch) spawn(touch.clientX, touch.clientY);
            }, { passive: true });
        }

        window.addEventListener("load", () => {
            window.setTimeout(() => document.body.classList.add("loaded"), 650);
        });

        window.addEventListener("resize", () => {
            resizeCanvas();
            resetParticles();
        });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                stopParticles();
                return;
            }
            startParticles();
        });

        resizeCanvas();
        resetParticles();
        startParticles();
        updateCountdown();
        window.setInterval(updateCountdown, 1000);
        initTimeline();
        initReveal();
        initMeter();
        initGreeting();
        initForever();
        initHugs();
        initLetter();
        initReasons();
        initPoem();
        initDateJar();
        initQuiz();
        initSecret();
        initMemories();
        initAudio();
        initScroll();
        initOpenWhen();
        initFinale();
        initWebsiteGate();
        initColorMoods();
        initDailyNotes();
        initSomedayPostcards();
        initLoveLanguages();
        initCoupons();
        initWriteBack();
        initChapterWashes();
        initColorsOfYou();
        initBouquet();
        initAlbum();
        initSparkleTrail();
        heroTitle.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                heroTitle.click();
            }
        });
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            if (!$("#introCurtain").hidden) $("#introCurtain").click();
            [passwordModal, memoryModal, secretPanel].forEach((panel) => {
                if (!panel.classList.contains("show")) return;
                panel.classList.remove("show");
                panel.setAttribute("aria-hidden", "true");
            });
        });

/* -------------------------------------------------------------------------- */

(function () {
        'use strict';

        // ─────────────────────────────────────────────────────
        // Message content.
        // ─────────────────────────────────────────────────────

        // Messages shown when she finds each hidden heart.
        const hiddenHeartMessages = [
            "You found one 💛 — I love the way you laugh",
            "Found it! 💛 — I love how soft your heart is",
            "There you are 💛 — I love your voice in the morning",
            "You found me 💛 — I love that you still get excited about small things",
            "Last one 💛 — I love that you found all of them, just like I knew you would"
        ];

        // Reasons that rain down when the gold heart button is tapped.
        const rainReasons = [
            "Your laugh makes everything better 💛",
            "You are kinder than you know 💛",
            "Same moon, same love 🌙",
            "Bhebbik 💛",
            "Ya rooh albe 💛",
            "Bmoot fike 💛",
            "Ma bedde ghayrik 💛",
            "You are my favourite thought 💛",
            "The way you care so deeply 💛",
            "Your voice is my favourite sound 💛",
            "You make me braver 💛",
            "Your patience amazes me 💛",
            "You are softer than you think 💛",
            "I love you across every mile 💛",
            "You are so easy to love 💛",
            "Your smile is everything 💛",
            "You are genuinely one of a kind 💛",
            "I choose you every single day 💛",
            "You are my calm place 💛",
            "Being loved by you is a gift 💛"
        ];

        // Heartbeat button messages.
        const heartbeatMessages = [
            "This beats for you 💗",
            "Every single beat, just for you 💗",
            "You are what it's beating for 💗",
            "Count every one — they're all yours 💗"
        ];

        // Compliments shown one by one when "Tell me something" is pressed.
        const compliments = [
            "You have a warmth that makes any room feel like home.",
            "The way you care about people is one of the most beautiful things about you.",
            "You are genuinely one of the most thoughtful people I have ever known.",
            "Your kindness is the kind that changes people. It changed me.",
            "There is something about your laugh that makes everything better immediately.",
            "I catch myself smiling just thinking about you — like right now.",
            "You are the kind of person songs are actually written about.",
            "Loving you is the easiest thing I have ever done.",
            "You make ordinary moments feel like the ones worth remembering.",
            "I would choose you in every life, in every version of the world.",
            "The way you say my name still does something to my heart.",
            "You are softer and stronger than you give yourself credit for.",
            "Your eyes when you are happy are one of my favourite things.",
            "You have this gentle way of making people feel seen. It is rare.",
            "I love who I am when I am with you.",
            "You are dangerously adorable and I am not sure you fully know it.",
            "If sweetness were a person, it would look exactly like you.",
            "You are my favourite notification, my favourite thought, my favourite everything.",
            "You could not be annoying if you tried. I have checked.",
            "The fact that you exist and are mine is genuinely unbelievable.",
            "You carry so much grace, even on the days you do not feel it.",
            "You are the reason I believe in the kind of love people write poems about.",
            "There is nobody I would rather figure out the world with than you.",
            "You are everything I did not know I needed until you were there.",
            "My favourite version of any day is one that has you in it.",
            "You are so easy to love, Vanessa. So incredibly easy.",
            "The distance could never undo how deeply I feel for you.",
            "You are the kind of beautiful that has nothing to do with how you look."
        ];

        // Constellation reveal message.
        const constellationMessage = "Even the stars spell out us ✶";

        // The full typewriter love letter.
        const typewriterLetter = `My dearest Vanessa,\n\nIf I could write you a letter long enough to fill the distance between us, I would. Instead, know this: every single day I wake up a little more certain that you are the best thing that has ever found me.\n\nYou have this way of making me feel like everything is going to be okay, even when I am worried, even when we are far apart, even when the silence between calls stretches too long.\n\nI love your honesty. I love your heart. I love how you love the people around you. I love that you are reading this right now, somewhere out there, and I hope it makes you feel even a fraction of how much I carry you with me.\n\nThis is not just a letter. It is a promise that I will keep writing them, keep saying it, keep choosing you.\n\nAll of me, always,\nHabib \u{1F49B}`;

        // Messages shown by the floating surprise.
        const petMessages = [
            "Psst… he loves you 💛",
            "You are very cute, just so you know 🐾",
            "He asked me to remind you: you are adored 💛",
            "Even I can see how much he loves you 🐱",
            "Peek-a-boo! Just checking you are okay 💛"
        ];

        // Idle messages.
        const idleMessages = [
            "Still here? Good. Stay a while with me 💛",
            "Take your time. I am not going anywhere 💛",
            "No rush. This page belongs to you 💛"
        ];

        // ─────────────────────────────────────────────────────
        // State
        // ─────────────────────────────────────────────────────
        const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        let heartsFound = 0;
        const TOTAL_HEARTS = 5;
        let complimentIdx = 0;
        let heartbeatMsgIdx = 0;
        let petMsgIdx = 0;
        let idleMsgIdx = 0;
        let idleShown = false;
        let lastActivity = Date.now();
        let isBeating = false;
        let lastScrollY = 0;
        let lastScrollTime = 0;
        let scrollHeartThrottle = null;
        let petVisible = false;
        let petBubbleEl = null;
        let twTyping = false;
        let twTimeoutId = null;

        function mk(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
        function after(ms, fn) { return window.setTimeout(fn, ms); }
        function burst(x, y, n) { if (typeof createBurst === "function") createBurst(x, y, n || 30); }

        // ─────────────────────────────────────────────────────
        // RAIN REASONS — gold heart button rains love notes
        // ─────────────────────────────────────────────────────
        const rainBtn = document.getElementById("rainBtn");

        function spawnRainNote() {
            if (prefersReduced()) return;
            const note = mk("div", "rain-note");
            note.textContent = rainReasons[Math.floor(Math.random() * rainReasons.length)];
            const x = 5 + Math.random() * 82;
            const rot = -10 + Math.random() * 20;
            note.style.left = x + "vw";
            note.style.top = "0";
            note.style.setProperty("--note-rot", rot + "deg");
            note.style.setProperty("--note-rot2", (rot + 8 + Math.random() * 6) + "deg");
            const dur = 5 + Math.random() * 3;
            note.style.setProperty("--note-dur", dur + "s");
            document.body.appendChild(note);
            after((dur + 0.5) * 1000, () => note.remove());
        }

        if (rainBtn) {
            rainBtn.addEventListener("click", () => {
                for (let i = 0; i < 8; i++) after(i * 360, spawnRainNote);
                const iv = window.setInterval(spawnRainNote, 400);
                after(8000, () => window.clearInterval(iv));
            });
        }

        // ─────────────────────────────────────────────────────
        // HIDDEN HEARTS — 5 tiny hearts scattered across sections
        // ─────────────────────────────────────────────────────
        const heartsCounter = document.getElementById("heartsCounter");
        const heartTooltip  = document.getElementById("heartTooltip");
        const allHeartsOv   = document.getElementById("allHeartsOverlay");
        const ahCloseBtn    = document.getElementById("ahCloseBtn");

        if (ahCloseBtn) ahCloseBtn.addEventListener("click", () => allHeartsOv.classList.remove("show"));
        allHeartsOv && allHeartsOv.addEventListener("click", (e) => { if (e.target === allHeartsOv) allHeartsOv.classList.remove("show"); });

        const heartPlacements = [
            { id: "dedication",      css: { top: "10px",    right: "12px" }, msg: 0 },
            { id: "reasons",         css: { bottom: "10px", left: "10px"  }, msg: 1 },
            { id: "timelineSection", css: { top: "10px",    right: "10px" }, msg: 2 },
            { id: "letter",          css: { bottom: "10px", right: "10px" }, msg: 3 },
            { id: "quiz",            css: { top: "10px",    left: "10px"  }, msg: 4 },
        ];

        function showHeartTooltip(heart, msgIdx) {
            if (!heartTooltip) return;
            heartTooltip.textContent = hiddenHeartMessages[msgIdx] || "You found a hidden heart 💛";
            heartTooltip.style.display = "block";
            heartTooltip.style.animation = "none";
            void heartTooltip.offsetWidth;
            heartTooltip.style.animation = "";
            const rect = heart.getBoundingClientRect();
            let top = rect.bottom + 12, left = rect.left + rect.width / 2;
            const tw = 230;
            if (left + tw / 2 > window.innerWidth - 10) left = window.innerWidth - tw / 2 - 10;
            if (left - tw / 2 < 10) left = tw / 2 + 10;
            if (top + 90 > window.innerHeight) top = rect.top - 98;
            heartTooltip.style.top = top + "px";
            heartTooltip.style.left = left + "px";
            heartTooltip.style.transform = "translateX(-50%)";
            after(3200, () => { heartTooltip.style.display = "none"; });
        }

        function handleHeartFound(heart, msgIdx) {
            if (heart.dataset.found === "true") return;
            heart.dataset.found = "true";
            heartsFound++;
            heart.classList.add("found");
            showHeartTooltip(heart, msgIdx);
            if (heartsCounter) {
                heartsCounter.textContent = "💛 Hidden hearts: " + heartsFound + "/" + TOTAL_HEARTS;
                heartsCounter.classList.remove("bump");
                void heartsCounter.offsetWidth;
                heartsCounter.classList.add("bump");
            }
            if (heartsFound >= TOTAL_HEARTS) {
                after(900, () => { allHeartsOv && allHeartsOv.classList.add("show"); after(50, () => ahCloseBtn && ahCloseBtn.focus()); });
            }
        }

        heartPlacements.forEach(({ id, css, msg }) => {
            const section = document.getElementById(id);
            if (!section) return;
            if (window.getComputedStyle(section).position === "static") section.style.position = "relative";
            const heart = mk("span", "hidden-heart");
            heart.textContent = "💛";
            heart.setAttribute("aria-label", "Hidden heart");
            heart.setAttribute("role", "button");
            heart.setAttribute("tabindex", "0");
            heart.dataset.found = "false";
            Object.assign(heart.style, css);
            heart.addEventListener("click",    () => handleHeartFound(heart, msg));
            heart.addEventListener("touchend", (e) => { e.preventDefault(); handleHeartFound(heart, msg); });
            heart.addEventListener("keydown",  (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleHeartFound(heart, msg); } });
            section.appendChild(heart);
        });

        // ─────────────────────────────────────────────────────
        // HEARTBEAT — Web Audio + visual pulse
        // ─────────────────────────────────────────────────────
        const heartbeatBtn = document.getElementById("heartbeatBtn");
        const heartbeatMsg = document.getElementById("heartbeatMsg");

        function playHeartbeatSound() {
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                function beat(t, decay) {
                    const osc = ctx.createOscillator(), gain = ctx.createGain();
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.frequency.setValueAtTime(90, t);
                    osc.frequency.exponentialRampToValueAtTime(32, t + 0.1);
                    gain.gain.setValueAtTime(0.45, t);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
                    osc.start(t); osc.stop(t + decay);
                }
                const now = ctx.currentTime;
                beat(now, 0.13); beat(now + 0.16, 0.2);
                beat(now + 0.78, 0.13); beat(now + 0.94, 0.2);
                after(2600, () => { try { ctx.close(); } catch (err) {} });
            } catch (err) {}
        }

        if (heartbeatBtn && heartbeatMsg) {
            let beatTimeout = null;
            heartbeatBtn.addEventListener("click", () => {
                if (!isBeating) {
                    isBeating = true;
                    heartbeatBtn.classList.add("beating");
                    if (!prefersReduced()) playHeartbeatSound();
                    heartbeatMsg.style.opacity = "0";
                    after(220, () => { heartbeatMsg.textContent = heartbeatMessages[heartbeatMsgIdx % heartbeatMessages.length]; heartbeatMsgIdx++; heartbeatMsg.style.opacity = "1"; });
                }
                if (beatTimeout) window.clearTimeout(beatTimeout);
                beatTimeout = after(5500, () => { isBeating = false; heartbeatBtn.classList.remove("beating"); });
            });
        }

        // ─────────────────────────────────────────────────────
        // COMPLIMENT GENERATOR — 28 sweet compliments
        // ─────────────────────────────────────────────────────
        const complimentDisplay = document.getElementById("complimentDisplay");
        const complimentBtnEl   = document.getElementById("complimentBtn");

        if (complimentDisplay && complimentBtnEl) {
            const shuffled = compliments.slice().sort(() => Math.random() - 0.5);
            complimentBtnEl.addEventListener("click", () => {
                const c = shuffled[complimentIdx % shuffled.length];
                complimentDisplay.style.opacity = "0";
                after(220, () => { complimentDisplay.textContent = `“${c}”`; complimentDisplay.style.opacity = "1"; complimentIdx++; });
                const rect = complimentBtnEl.getBoundingClientRect();
                burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);
            });
        }

        // ─────────────────────────────────────────────────────
        // SHOOTING STAR — periodic, tap to catch it
        // ─────────────────────────────────────────────────────
        const starCaughtEl = document.getElementById("starCaughtMsg");

        function launchShootingStar() {
            if (prefersReduced()) return;
            const star = mk("div", "shooting-star");
            star.textContent = "⭐";
            const startX = 55 + Math.random() * 38, startY = 4 + Math.random() * 22;
            star.style.left = startX + "vw";
            star.style.top  = startY + "vh";
            const dx = -(startX + 15 + Math.random() * 35), dy = 38 + Math.random() * 32, dur = 3 + Math.random() * 2;
            star.style.setProperty("--sdx", dx + "vw");
            star.style.setProperty("--sdy", dy + "vh");
            star.style.setProperty("--star-dur", dur + "s");
            let caught = false;
            function catchStar() {
                if (caught) return; caught = true;
                star.style.opacity = "0";
                after(200, () => star.remove());
                if (starCaughtEl) { starCaughtEl.classList.add("show"); after(4200, () => starCaughtEl.classList.remove("show")); }
                const rx = parseFloat(star.style.left) / 100 * window.innerWidth;
                const ry = parseFloat(star.style.top)  / 100 * window.innerHeight;
                burst(rx, ry, 50);
            }
            star.addEventListener("click", catchStar);
            star.addEventListener("touchstart", (e) => { e.preventDefault(); catchStar(); }, { passive: false });
            document.body.appendChild(star);
            after((dur + 0.3) * 1000, () => { if (!caught) star.remove(); });
        }

        function scheduleStar() { const d = 16000 + Math.random() * 14000; after(d, () => { launchShootingStar(); scheduleStar(); }); }
        after(9000, () => { launchShootingStar(); scheduleStar(); });

        // ─────────────────────────────────────────────────────
        // CONSTELLATION — tap stars to form a heart
        // ─────────────────────────────────────────────────────
        const constField = document.getElementById("constellationField");
        const constMsg   = document.getElementById("constellationMsg");

        if (constField && constMsg) {
            const starPos = [[50,14],[32,19],[16,34],[12,51],[19,66],[34,77],[50,87],[66,77],[81,66],[88,51],[84,34],[68,19]];
            const edges   = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,0]];
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            svg.setAttribute("class", "constellation-svg");
            constField.insertBefore(svg, constField.firstChild);
            const starEls = [];
            let litCount = 0;

            starPos.forEach(([x, y], i) => {
                const btn = mk("button", "const-star-btn");
                btn.type = "button";
                btn.setAttribute("aria-label", "Star " + (i + 1));
                btn.style.left = x + "%"; btn.style.top = y + "%";
                const core = mk("div", "const-star-core");
                btn.appendChild(core);
                constField.appendChild(btn);
                starEls.push(btn);
                btn.addEventListener("click", () => {
                    if (btn.classList.contains("lit")) return;
                    btn.classList.add("lit"); litCount++;
                    edges.forEach(([a, b]) => {
                        if ((a === i && starEls[b] && starEls[b].classList.contains("lit")) ||
                            (b === i && starEls[a] && starEls[a].classList.contains("lit"))) drawConstLine(a, b);
                    });
                    if (litCount >= starPos.length) {
                        after(260, () => { constMsg.style.opacity = "0"; after(280, () => { constMsg.textContent = constellationMessage; constMsg.style.opacity = "1"; }); });
                        const fr = constField.getBoundingClientRect();
                        burst(fr.left + fr.width / 2, fr.top + fr.height / 2, 60);
                    } else {
                        constMsg.textContent = litCount + " of " + starPos.length + " stars found… ✶";
                    }
                });
            });

            function drawConstLine(a, b) {
                const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                line.setAttribute("x1", starPos[a][0] + "%"); line.setAttribute("y1", starPos[a][1] + "%");
                line.setAttribute("x2", starPos[b][0] + "%"); line.setAttribute("y2", starPos[b][1] + "%");
                line.style.stroke = "var(--dark-accent)";
                line.style.opacity = "0.7";
                line.setAttribute("stroke-width", "1.5");
                line.setAttribute("stroke-linecap", "round");
                svg.appendChild(line);
            }
        }

        // ─────────────────────────────────────────────────────
        // TYPEWRITER LOVE LETTER — auto-starts on scroll into view
        // ─────────────────────────────────────────────────────
        const twDisplay = document.getElementById("twLetterDisplay");
        const twBtn     = document.getElementById("twLetterBtn");

        function startTypewriter() {
            if (twTyping) return;
            twTyping = true;
            twBtn.disabled = true;
            twBtn.textContent = "Writing…";
            twDisplay.textContent = "";
            const cursor = mk("span", "poem-cursor");
            twDisplay.appendChild(cursor);
            let i = 0;
            function typeChar() {
                if (i >= typewriterLetter.length) { twTyping = false; twBtn.disabled = false; twBtn.textContent = "Read it again 💛"; return; }
                twDisplay.textContent = typewriterLetter.slice(0, i + 1);
                twDisplay.appendChild(cursor);
                twDisplay.scrollTop = twDisplay.scrollHeight;
                i++;
                const ch = typewriterLetter[i - 1];
                const delay = ch === "\n" ? 75 : (ch === "." || ch === ",") ? 52 + Math.random() * 38 : 20 + Math.random() * 18;
                twTimeoutId = after(delay, typeChar);
            }
            typeChar();
        }

        if (twDisplay && twBtn) {
            const twSection = document.getElementById("typewriterSection");
            if (twSection && !prefersReduced()) {
                const twObs = new IntersectionObserver((entries) => {
                    entries.forEach((e) => { if (e.isIntersecting && !twTyping && !twBtn.disabled) { after(500, startTypewriter); twObs.unobserve(twSection); } });
                }, { threshold: 0.28 });
                twObs.observe(twSection);
            }
            twBtn.addEventListener("click", () => {
                if (twTimeoutId) { window.clearTimeout(twTimeoutId); twTimeoutId = null; }
                twTyping = false; twBtn.disabled = false; startTypewriter();
            });
        }

        // ─────────────────────────────────────────────────────
        // FLOATING PET — cute gold cat peeks from right edge
        // ─────────────────────────────────────────────────────
        (function () {
            const petEl = mk("div", "floating-pet");
            petEl.setAttribute("aria-label", "Friendly cat");
            petEl.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56" width="64" height="56" aria-hidden="true"><ellipse cx="32" cy="42" rx="23" ry="15" fill="#c99a55"/><circle cx="32" cy="23" r="16" fill="#c99a55"/><polygon points="17,13 12,2 23,11" fill="#c99a55"/><polygon points="47,13 52,2 41,11" fill="#c99a55"/><polygon points="17,13 13,5 21,11" fill="#e8c87a" opacity="0.7"/><polygon points="47,13 51,5 43,11" fill="#e8c87a" opacity="0.7"/><circle cx="25" cy="22" r="4.5" fill="#1a0e09"/><circle cx="39" cy="22" r="4.5" fill="#1a0e09"/><circle cx="26.5" cy="20.5" r="1.5" fill="white"/><circle cx="40.5" cy="20.5" r="1.5" fill="white"/><ellipse cx="32" cy="27" rx="2.5" ry="1.5" fill="#c87050"/><path d="M29 29 Q32 32 35 29" stroke="#8b4040" stroke-width="1.2" fill="none" stroke-linecap="round"/><line x1="10" y1="26" x2="24" y2="27" stroke="#7a6030" stroke-width="0.8" opacity="0.55"/><line x1="10" y1="29" x2="24" y2="29" stroke="#7a6030" stroke-width="0.8" opacity="0.55"/><line x1="40" y1="27" x2="54" y2="26" stroke="#7a6030" stroke-width="0.8" opacity="0.55"/><line x1="40" y1="29" x2="54" y2="29" stroke="#7a6030" stroke-width="0.8" opacity="0.55"/><text x="22" y="54" font-size="13" fill="#c81e55">💛</text></svg>';
            petEl.style.right = "12px";
            petEl.style.bottom = "150px";
            petEl.style.opacity = "0";
            petEl.style.pointerEvents = "none";
            document.body.appendChild(petEl);

            function showPet() {
                petVisible = true;
                petEl.style.opacity = "1";
                petEl.style.pointerEvents = "auto";
                if (petBubbleEl) { petBubbleEl.remove(); petBubbleEl = null; }
                petBubbleEl = mk("div", "pet-bubble");
                petBubbleEl.textContent = petMessages[petMsgIdx % petMessages.length];
                petMsgIdx++;
                document.body.appendChild(petBubbleEl);
                after(30, () => { const pr = petEl.getBoundingClientRect(); petBubbleEl.style.right = "86px"; petBubbleEl.style.bottom = Math.max(20, window.innerHeight - pr.bottom + pr.height * 0.4) + "px"; });
                after(3600, hidePet);
            }
            function hidePet() { petVisible = false; petEl.style.opacity = "0"; petEl.style.pointerEvents = "none"; after(600, () => { if (petBubbleEl) { petBubbleEl.remove(); petBubbleEl = null; } }); }

            petEl.addEventListener("click",    () => petVisible ? hidePet() : showPet());
            petEl.addEventListener("touchend", (e) => { e.preventDefault(); petVisible ? hidePet() : showPet(); }, { passive: false });

            function schedulePet() { const d = 28000 + Math.random() * 18000; after(d, () => { if (!petVisible) showPet(); schedulePet(); }); }
            after(14000, schedulePet);
        })();

        // ─────────────────────────────────────────────────────
        // IDLE DETECTION — 20-second no-interaction message
        // ─────────────────────────────────────────────────────
        const idleFloatEl = document.getElementById("idleFloat");

        function resetIdle() {
            lastActivity = Date.now();
            if (idleShown && idleFloatEl) { idleShown = false; idleFloatEl.classList.remove("show"); }
        }
        function checkIdle() {
            if (!idleFloatEl || idleShown) return;
            if (Date.now() - lastActivity >= 20000) {
                idleShown = true;
                idleFloatEl.textContent = idleMessages[idleMsgIdx % idleMessages.length];
                idleMsgIdx++;
                idleFloatEl.classList.add("show");
                after(5500, () => { idleFloatEl.classList.remove("show"); idleShown = false; });
            }
        }
        ["pointermove","pointerdown","keydown","touchstart","scroll","click"].forEach((ev) => document.addEventListener(ev, resetIdle, { passive: true }));
        window.setInterval(checkIdle, 5000);

        // ─────────────────────────────────────────────────────
        // DOUBLE-TAP / DOUBLE-CLICK — heart burst at tap spot
        // ─────────────────────────────────────────────────────
        let lastTap = 0, lastTapX = 0, lastTapY = 0;

        document.addEventListener("touchend", (e) => {
            const now = Date.now(), touch = e.changedTouches[0];
            if (!touch) return;
            const dx = Math.abs(touch.clientX - lastTapX), dy = Math.abs(touch.clientY - lastTapY);
            if (now - lastTap < 340 && dx < 34 && dy < 34) { burst(touch.clientX, touch.clientY, 30); lastTap = 0; }
            else { lastTap = now; lastTapX = touch.clientX; lastTapY = touch.clientY; }
        }, { passive: true });

        document.addEventListener("dblclick", (e) => {
            if (e.target.closest("button,a,input,select,textarea")) return;
            burst(e.clientX, e.clientY, 30);
        });

        // ─────────────────────────────────────────────────────
        // FAST-SCROLL HEARTS — hearts trail on rapid scroll
        // ─────────────────────────────────────────────────────
        const scrollEmoji = ["💛", "❤", "🌸", "✶", "💕"];

        window.addEventListener("scroll", () => {
            if (prefersReduced() || scrollHeartThrottle) return;
            const now = Date.now(), dy = Math.abs(window.scrollY - lastScrollY), dt = now - lastScrollTime || 1;
            if (dy / dt > 1.1 && dy > 50) {
                for (let i = 0; i < 3; i++) {
                    after(i * 80, () => {
                        const h = mk("div", "scroll-heart");
                        h.textContent = scrollEmoji[Math.floor(Math.random() * scrollEmoji.length)];
                        h.style.left = (18 + Math.random() * 64) + "vw";
                        h.style.top  = (25 + Math.random() * 50) + "vh";
                        document.body.appendChild(h);
                        after(1100, () => h.remove());
                    });
                }
                scrollHeartThrottle = after(380, () => { scrollHeartThrottle = null; });
            }
            lastScrollY = window.scrollY; lastScrollTime = now;
        }, { passive: true });

    })();

/* -------------------------------------------------------------------------- */
