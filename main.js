// ==================== SIMULADOR DE TEMPERATURA ====================
class SimuladorTemperatura {
    constructor() {
        // Variáveis de controle
        this.intervalId = null;
        this.isRunning = false;
        
        // Dados de temperatura
        this.temperatureData = [];
        this.timestamps = [];
        this.currentTemp = 25;
        this.maxTemp = -Infinity;
        this.minTemp = Infinity;
        this.tempSum = 0;
        
        // Elementos DOM
        this.currentTempElement = document.getElementById('currentTemp');
        this.currentTimeElement = document.getElementById('currentTime');
        this.avgTempElement = document.getElementById('avgTemp');
        this.maxTempElement = document.getElementById('maxTemp');
        this.minTempElement = document.getElementById('minTemp');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.statusText = document.getElementById('statusText');
        this.statusDetail = document.getElementById('statusDetail');
        this.firebaseInfo = document.getElementById('firebaseInfo');
        
        // Gráfico
        this.chart = null;
        
        // Inicializar
        this.init();
    }
    
    async init() {
        this.initChart();
        this.setupEventListeners();
        await this.loadHistoricalData();
        this.updateFirebaseInfo();
        console.log('🚀 Simulador pronto!');
    }
    
    initChart() {
        const canvas = document.getElementById('tempChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.timestamps,
                datasets: [{
                    label: 'Temperatura (°C)',
                    data: this.temperatureData,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    pointRadius: 4,
                    pointHoverRadius: 8,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: 'white',
                    pointBorderWidth: 2,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        min: 15,
                        max: 35,
                        title: {
                            display: true,
                            text: 'Temperatura (°C)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Horário'
                        }
                    }
                }
            }
        });
    }
    
    setupEventListeners() {
        const btnStart = document.getElementById('btnStart');
        const btnStop = document.getElementById('btnStop');
        const btnReset = document.getElementById('btnReset');
        
        if (btnStart) btnStart.addEventListener('click', () => this.start());
        if (btnStop) btnStop.addEventListener('click', () => this.stop());
        if (btnReset) btnReset.addEventListener('click', () => this.reset());
    }
    
    generateRandomTemperature() {
        // Gera temperatura entre 15°C e 35°C com variação realista
        const min = 15;
        const max = 35;
        const randomValue = Math.random();
        let newTemp = min + (randomValue * (max - min));
        
        // Suavizar a transição baseado na temperatura atual
        newTemp = this.currentTemp * 0.7 + newTemp * 0.3;
        
        return newTemp;
    }
    
    updateStats() {
        // Atualizar temperatura atual
        if (this.currentTempElement) {
            this.currentTempElement.innerHTML = this.currentTemp.toFixed(1) + '<span class="unit">°C</span>';
        }
        
        // Atualizar horário
        const now = new Date();
        if (this.currentTimeElement) {
            this.currentTimeElement.innerHTML = now.toLocaleTimeString('pt-BR');
        }
        
        // Calcular média
        const avg = this.temperatureData.length > 0 ? this.tempSum / this.temperatureData.length : 0;
        if (this.avgTempElement) {
            this.avgTempElement.innerHTML = avg.toFixed(1) + '<span class="unit">°C</span>';
        }
        
        // Atualizar máxima e mínima
        if (this.temperatureData.length > 0) {
            if (this.maxTempElement) {
                this.maxTempElement.innerHTML = this.maxTemp.toFixed(1) + '<span class="unit">°C</span>';
            }
            if (this.minTempElement) {
                this.minTempElement.innerHTML = this.minTemp.toFixed(1) + '<span class="unit">°C</span>';
            }
        }
        
        // Animação no card atual
        const currentCard = document.querySelector('.current-temp');
        if (currentCard) {
            currentCard.classList.add('pulse');
            setTimeout(() => currentCard.classList.remove('pulse'), 500);
        }
    }
    
    updateChart() {
        if (!this.chart) return;
        
        this.chart.data.datasets[0].data = [...this.temperatureData];
        this.chart.data.labels = [...this.timestamps];
        this.chart.update();
    }
    
    async updateTemperature() {
        // Gerar nova temperatura
        this.currentTemp = this.generateRandomTemperature();
        
        // Adicionar aos arrays
        this.temperatureData.push(this.currentTemp);
        const now = new Date();
        const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        this.timestamps.push(timeStr);
        
        // Manter apenas últimos 20
        if (this.temperatureData.length > 20) {
            const removed = this.temperatureData.shift();
            this.tempSum -= removed;
            this.timestamps.shift();
        }
        
        // Atualizar estatísticas
        this.maxTemp = Math.max(this.maxTemp, this.currentTemp);
        this.minTemp = Math.min(this.minTemp, this.currentTemp);
        this.tempSum += this.currentTemp;
        
        // Calcular média
        const avgTemp = this.tempSum / this.temperatureData.length;
        
        // Atualizar interface
        this.updateStats();
        this.updateChart();
        
        // Preparar dados para salvar
        const dataToSave = {
            temperatura: this.currentTemp,
            maxima: this.maxTemp,
            minima: this.minTemp,
            media: avgTemp
        };
        
        // Tentar salvar no Firebase, se falhar usar localStorage
        const saved = await firebaseService.saveTemperature(dataToSave);
        if (!saved) {
            firebaseService.saveToLocalStorage(dataToSave);
        }
        
        // Atualizar status
        if (this.isRunning && this.statusDetail) {
            this.statusDetail.textContent = `Última atualização: ${timeStr}`;
        }
    }
    
    async loadHistoricalData() {
        // Tentar carregar do Firebase primeiro
        let history = await firebaseService.loadHistory(20);
        
        // Se não tiver dados no Firebase, tentar localStorage
        if (history.length === 0) {
            history = firebaseService.loadFromLocalStorage();
        }
        
        if (history.length > 0) {
            history.slice(-20).forEach(item => {
                this.temperatureData.push(item.temperatura);
                this.timestamps.push(item.dataHora.split(' ')[1] || '--:--:--');
                this.tempSum += item.temperatura;
                this.maxTemp = Math.max(this.maxTemp, item.temperatura);
                this.minTemp = Math.min(this.minTemp, item.temperatura);
            });
            this.currentTemp = this.temperatureData[this.temperatureData.length - 1] || 25;
            this.updateStats();
            this.updateChart();
        } else {
            // Dados de exemplo
            for (let i = 0; i < 5; i++) {
                const temp = 20 + Math.random() * 10;
                this.temperatureData.push(temp);
                this.timestamps.push('--:--:--');
                this.tempSum += temp;
                this.maxTemp = Math.max(this.maxTemp, temp);
                this.minTemp = Math.min(this.minTemp, temp);
            }
            this.currentTemp = this.temperatureData[this.temperatureData.length - 1];
            this.updateStats();
            this.updateChart();
        }
    }
    
    updateFirebaseInfo() {
        const isConfigured = firebaseService.isConfigured();
        const infoDiv = document.getElementById('firebaseInfo');
        
        if (!infoDiv) return;
        
        if (isConfigured) {
            infoDiv.style.background = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
            infoDiv.innerHTML = `
                <div class="info-icon">✅</div>
                <div class="info-text">Firebase conectado! Dados sendo salvos em tempo real.</div>
            `;
        } else {
            infoDiv.style.background = 'linear-gradient(135deg, #ffc107 0%, #fd7e14 100%)';
            infoDiv.innerHTML = `
                <div class="info-icon">⚠️</div>
                <div class="info-text">
                    <strong>Modo offline:</strong> Firebase não configurado. Dados salvos apenas no navegador.<br>
                    <small>Para configurar, edite o arquivo firebase.js com suas credenciais.</small>
                </div>
            `;
        }
    }
    
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.intervalId = setInterval(() => this.updateTemperature(), 5000);
        
        // Atualizar status
        if (this.statusIndicator) {
            this.statusIndicator.className = 'status-indicator active';
        }
        if (this.statusText) {
            this.statusText.innerHTML = '🟢 Simulação Ativa';
        }
        if (this.statusDetail) {
            this.statusDetail.innerHTML = 'Atualizando a cada 5 segundos...';
        }
        
        console.log('▶️ Simulação iniciada');
    }
    
    stop() {
        if (!this.isRunning) return;
        
        clearInterval(this.intervalId);
        this.isRunning = false;
        this.intervalId = null;
        
        // Atualizar status
        if (this.statusIndicator) {
            this.statusIndicator.className = 'status-indicator';
        }
        if (this.statusText) {
            this.statusText.innerHTML = '🔴 Simulação Parada';
        }
        if (this.statusDetail) {
            this.statusDetail.innerHTML = 'Clique em "Iniciar" para continuar';
        }
        
        console.log('⏹️ Simulação parada');
    }
    
    async reset() {
        // Parar simulação
        if (this.isRunning) {
            this.stop();
        }
        
        // Resetar variáveis
        this.temperatureData = [];
        this.timestamps = [];
        this.currentTemp = 25;
        this.maxTemp = -Infinity;
        this.minTemp = Infinity;
        this.tempSum = 0;
        
        // Resetar gráfico
        if (this.chart) {
            this.chart.data.datasets[0].data = [];
            this.chart.data.labels = [];
            this.chart.update();
        }
        
        // Resetar display
        if (this.currentTempElement) this.currentTempElement.innerHTML = '--<span class="unit">°C</span>';
        if (this.currentTimeElement) this.currentTimeElement.innerHTML = '--:--:--';
        if (this.avgTempElement) this.avgTempElement.innerHTML = '--<span class="unit">°C</span>';
        if (this.maxTempElement) this.maxTempElement.innerHTML = '--<span class="unit">°C</span>';
        if (this.minTempElement) this.minTempElement.innerHTML = '--<span class="unit">°C</span>';
        
        // Atualizar status
        if (this.statusDetail) {
            this.statusDetail.innerHTML = 'Dados resetados. Clique em "Iniciar" para começar';
        }
        
        console.log('🔄 Dados resetados');
    }
}

// Inicializar quando a página carregar
let simulador;

document.addEventListener('DOMContentLoaded', () => {
    simulador = new SimuladorTemperatura();
});