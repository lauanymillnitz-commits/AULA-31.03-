// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD3MrBw3ncDijsPIWgSZqGnqhtdJa5R1KQ",
  authDomain: "site-1-77bbb.firebaseapp.com",
  projectId: "site-1-77bbb",
  storageBucket: "site-1-77bbb.firebasestorage.app",
  messagingSenderId: "391615966591",
  appId: "1:391615966591:web:8cf80f9178f6b16c3bbe4a",
  measurementId: "G-81K2XR05G3"
};

// ==================== SERVIÇO DO FIREBASE ====================
class FirebaseService {
    constructor() {
        this.db = null;
        this.isInitialized = false;
    }
    
    // Inicializar Firebase
    initialize() {
        try {
            // Verificar se o Firebase está disponível
            if (typeof firebase === 'undefined') {
                console.warn('⚠️ Firebase não carregado');
                return false;
            }
            
            // Verificar se já existe app inicializado
            if (!firebase.apps.length) {
                // Verificar se as credenciais foram configuradas
                if (firebaseConfig.apiKey === "SUA_API_KEY_AQUI") {
                    console.warn('⚠️ Firebase não configurado. Use as credenciais do seu projeto Firebase.');
                    return false;
                }
                
                firebase.initializeApp(firebaseConfig);
                this.db = firebase.database();
                this.isInitialized = true;
                console.log('✅ Firebase inicializado com sucesso');
                return true;
            } else {
                this.db = firebase.database();
                this.isInitialized = true;
                console.log('✅ Firebase já estava inicializado');
                return true;
            }
        } catch (error) {
            console.error('❌ Erro ao inicializar Firebase:', error);
            this.isInitialized = false;
            return false;
        }
    }
    
    // Verificar se Firebase está configurado e funcionando
    isConfigured() {
        return this.isInitialized && this.db !== null;
    }
    
    // Salvar temperatura no Firebase
    async saveTemperature(data) {
        if (!this.isConfigured()) {
            return false;
        }
        
        try {
            const timestamp = Date.now();
            const temperatureData = {
                temperatura: parseFloat(data.temperatura.toFixed(2)),
                maxima: parseFloat(data.maxima.toFixed(2)),
                minima: parseFloat(data.minima.toFixed(2)),
                media: parseFloat(data.media.toFixed(2)),
                timestamp: new Date().toISOString(),
                dataHora: new Date().toLocaleString('pt-BR')
            };
            
            await this.db.ref(`temperaturas/${timestamp}`).set(temperatureData);
            console.log('💾 Dados salvos no Firebase:', temperatureData.temperatura + '°C');
            return true;
        } catch (error) {
            console.error('❌ Erro ao salvar no Firebase:', error);
            return false;
        }
    }
    
    // Carregar histórico do Firebase
    async loadHistory(limit = 20) {
        if (!this.isConfigured()) {
            return [];
        }
        
        try {
            const snapshot = await this.db.ref('temperaturas')
                .orderByKey()
                .limitToLast(limit)
                .once('value');
            
            const data = snapshot.val();
            if (!data) return [];
            
            const history = Object.values(data).reverse();
            console.log(`📊 Carregados ${history.length} registros do Firebase`);
            return history;
        } catch (error) {
            console.error('❌ Erro ao carregar histórico:', error);
            return [];
        }
    }
    
    // Limpar todos os dados do Firebase
    async clearDatabase() {
        if (!this.isConfigured()) {
            return false;
        }
        
        try {
            await this.db.ref('temperaturas').remove();
            console.log('🗑️ Dados do Firebase limpos');
            return true;
        } catch (error) {
            console.error('❌ Erro ao limpar Firebase:', error);
            return false;
        }
    }
    
    // Salvar no localStorage (fallback)
    saveToLocalStorage(data) {
        try {
            let history = localStorage.getItem('temperaturas_fallback');
            history = history ? JSON.parse(history) : [];
            
            const newData = {
                ...data,
                timestamp: Date.now(),
                dataHora: new Date().toLocaleString('pt-BR')
            };
            
            history.push(newData);
            
            // Manter apenas últimos 100 registros
            if (history.length > 100) history.shift();
            
            localStorage.setItem('temperaturas_fallback', JSON.stringify(history));
            console.log('💾 Dados salvos no localStorage');
            return true;
        } catch (error) {
            console.error('❌ Erro ao salvar no localStorage:', error);
            return false;
        }
    }
    
    // Carregar do localStorage (fallback)
    loadFromLocalStorage() {
        try {
            const history = localStorage.getItem('temperaturas_fallback');
            if (!history) return [];
            
            const data = JSON.parse(history);
            console.log(`📊 Carregados ${data.length} registros do localStorage`);
            return data;
        } catch (error) {
            console.error('❌ Erro ao carregar do localStorage:', error);
            return [];
        }
    }
    
    // Limpar localStorage
    clearLocalStorage() {
        try {
            localStorage.removeItem('temperaturas_fallback');
            console.log('🗑️ Dados do localStorage limpos');
            return true;
        } catch (error) {
            console.error('❌ Erro ao limpar localStorage:', error);
            return false;
        }
    }
}

// Criar instância global
const firebaseService = new FirebaseService();

// Tentar inicializar automaticamente quando a página carregar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        firebaseService.initialize();
    });
} else {
    firebaseService.initialize();
}