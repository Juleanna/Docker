import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Copy, Download, Upload, Save, FolderOpen, Undo, Redo, Moon, Sun, Network, AlertCircle, CheckCircle, Copy as CopyIcon, Eye, EyeOff } from 'lucide-react';
import YAML from 'yaml';
import JSZip from 'jszip';
import Ajv from 'ajv';

export default function DockerComposeBuilder() {
  const [services, setServices] = useState([
    {
      id: 1,
      name: 'app',
      image: 'node:18-alpine',
      buildContext: '',
      dockerfile: '',
      ports: ['3000:3000'],
      volumes: ['.:/app'],
      environment: ['NODE_ENV=production'],
      envMode: 'inline',
      envFiles: ['.env'],
      command: '',
      restart: 'unless-stopped',
      dependsOn: [],
      networks: ['default'],
      healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
      resources: { cpus: '', memory: '' },
      labels: [],
      extraHosts: [],
      privileged: false
    }
  ]);

  const [networks, setNetworks] = useState([
    { name: 'default', driver: 'bridge' }
  ]);

  const [volumes, setVolumes] = useState([]);
  const [version, setVersion] = useState('3.8');
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [darkMode, setDarkMode] = useState(false);
  const [savedConfigs, setSavedConfigs] = useState([]);
  const [showValidation, setShowValidation] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [showNetworkDiagram, setShowNetworkDiagram] = useState(false);
  // .env файл проекта
  const [envFileName, setEnvFileName] = useState('.env');
  const [envFileText, setEnvFileText] = useState('');
  const [isEnvModalOpen, setIsEnvModalOpen] = useState(false);
  // Modal сохранения конфигурации
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');

  // Популярні Docker образи
  const popularImages = [
    'nginx:alpine', 'node:18-alpine', 'python:3.11-slim', 'postgres:15-alpine',
    'mysql:8.0', 'redis:alpine', 'mongodb:latest', 'rabbitmq:management',
    'elasticsearch:8.11.0', 'php:8.2-fpm', 'mariadb:latest', 'ubuntu:22.04'
  ];

  // Завантаження збережених конфігурацій з localStorage
  useEffect(() => {
    const saved = localStorage.getItem('dockerComposeSavedConfigs');
    if (saved) {
      setSavedConfigs(JSON.parse(saved));
    }
    
    const theme = localStorage.getItem('dockerComposeTheme');
    if (theme === 'dark') {
      setDarkMode(true);
    }
  }, []);

  // Збереження історії для undo/redo
  const saveToHistory = () => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ services: JSON.parse(JSON.stringify(services)), networks: JSON.parse(JSON.stringify(networks)), volumes: JSON.parse(JSON.stringify(volumes)) });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setServices(JSON.parse(JSON.stringify(prev.services)));
      setNetworks(JSON.parse(JSON.stringify(prev.networks)));
      setVolumes(JSON.parse(JSON.stringify(prev.volumes)));
      setHistoryIndex(historyIndex - 1);
    }
  };

  // Сохранение пресета с именем (локальный storage)
  const performSave = (nameInput) => {
    const name = (nameInput ?? saveName ?? '').trim();
    if (!name) return;
    const config = {
      name,
      date: new Date().toISOString(),
      services: JSON.parse(JSON.stringify(services)),
      networks: JSON.parse(JSON.stringify(networks)),
      volumes: JSON.parse(JSON.stringify(volumes)),
      version,
    };
    const newConfigs = [...savedConfigs, config];
    setSavedConfigs(newConfigs);
    localStorage.setItem('dockerComposeSavedConfigs', JSON.stringify(newConfigs));
    setIsSaveOpen(false);
    setSaveName('');
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setServices(JSON.parse(JSON.stringify(next.services)));
      setNetworks(JSON.parse(JSON.stringify(next.networks)));
      setVolumes(JSON.parse(JSON.stringify(next.volumes)));
      setHistoryIndex(historyIndex + 1);
    }
  };

  const addService = () => {
    saveToHistory();
    const newId = Math.max(...services.map(s => s.id), 0) + 1;
    setServices([...services, {
      id: newId,
      name: `service_${newId}`,
      image: '',
      buildContext: '',
      dockerfile: '',
      ports: [],
      volumes: [],
      environment: [],
      envMode: 'inline',
      envFiles: ['.env'],
      command: '',
      restart: 'no',
      dependsOn: [],
      networks: ['default'],
      healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
      resources: { cpus: '', memory: '' },
      labels: [],
      extraHosts: [],
      privileged: false
    }]);
  };

  const duplicateService = (id) => {
    saveToHistory();
    const service = services.find(s => s.id === id);
    const newId = Math.max(...services.map(s => s.id), 0) + 1;
    const duplicate = JSON.parse(JSON.stringify(service));
    duplicate.id = newId;
    duplicate.name = `${service.name}_copy`;
    setServices([...services, duplicate]);
  };

  const updateService = (id, field, value) => {
    setServices(services.map(s => 
      s.id === id ? { ...s, [field]: value } : s
    ));
  };

  const deleteService = (id) => {
    saveToHistory();
    setServices(services.filter(s => s.id !== id));
  };

  const moveService = (id, direction) => {
    saveToHistory();
    const index = services.findIndex(s => s.id === id);
    if ((direction === 'up' && index > 0) || (direction === 'down' && index < services.length - 1)) {
      const newServices = [...services];
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      [newServices[index], newServices[newIndex]] = [newServices[newIndex], newServices[index]];
      setServices(newServices);
    }
  };

  const addArrayItem = (serviceId, field) => {
    setServices(services.map(s => 
      s.id === serviceId ? { ...s, [field]: [...s[field], ''] } : s
    ));
  };

  const updateArrayItem = (serviceId, field, index, value) => {
    setServices(services.map(s => {
      if (s.id === serviceId) {
        const newArray = [...s[field]];
        newArray[index] = value;
        return { ...s, [field]: newArray };
      }
      return s;
    }));
  };

  const removeArrayItem = (serviceId, field, index) => {
    setServices(services.map(s => {
      if (s.id === serviceId) {
        return { ...s, [field]: s[field].filter((_, i) => i !== index) };
      }
      return s;
    }));
  };

  const addNetwork = () => {
    const newName = `network_${networks.length + 1}`;
    setNetworks([...networks, { name: newName, driver: 'bridge' }]);
  };

  const updateNetwork = (index, field, value) => {
    const newNetworks = [...networks];
    newNetworks[index][field] = value;
    setNetworks(newNetworks);
  };

  const deleteNetwork = (index) => {
    const networkName = networks[index].name;
    setNetworks(networks.filter((_, i) => i !== index));
    // Видалити мережу з усіх сервісів
    setServices(services.map(s => ({
      ...s,
      networks: s.networks.filter(n => n !== networkName)
    })));
  };

  const addVolume = () => {
    const newName = `volume_${volumes.length + 1}`;
    setVolumes([...volumes, { name: newName, driver: 'local' }]);
  };

  const updateVolume = (index, field, value) => {
    const newVolumes = [...volumes];
    newVolumes[index][field] = value;
    setVolumes(newVolumes);
  };

  const deleteVolume = (index) => {
    setVolumes(volumes.filter((_, i) => i !== index));
  };

  const validateConfig = () => {
    const errors = [];
    
    services.forEach(service => {
      if (!service.name) {
        errors.push(`Сервіс без назви`);
      }
      if (!service.image && !service.buildContext) {
        errors.push(`${service.name}: потрібен image або build context`);
      }
      
      // Перевірка портів
      service.ports.forEach(port => {
        if (port && !port.match(/^\d+:\d+$/)) {
          errors.push(`${service.name}: неправильний формат порту "${port}". Використовуйте формат HOST:CONTAINER`);
        }
      });

      // Перевірка depends_on
      service.dependsOn.forEach(dep => {
        if (dep && !services.find(s => s.name === dep)) {
          errors.push(`${service.name}: залежність "${dep}" не знайдена`);
        }
      });
    });

    // Перевірка дублікатів назв
    const names = services.map(s => s.name);
    const duplicates = names.filter((name, index) => names.indexOf(name) !== index);
    if (duplicates.length > 0) {
      errors.push(`Дубльовані назви сервісів: ${[...new Set(duplicates)].join(', ')}`);
    }

    // Ajv schema check
    try {
      const obj = buildComposeObject();
      const ok = validateAjv(obj);
      if (!ok && validateAjv.errors) {
        validateAjv.errors.forEach(e => {
          errors.push(`Schema: ${e.instancePath || '/'} ${e.message}`);
        });
      }
    } catch (err) {
      errors.push(`Validation error: ${err?.message || err}`);
    }

    setValidationErrors(errors);
    setShowValidation(true);
    return errors.length === 0;
  };

  const buildComposeObject = () => {
    const obj = {};
    if (version) obj.version = String(version);
    const svcObj = {};
    services.forEach(s => {
      if (!s.name) return;
      const o = {};
      if (s.image) o.image = s.image;
      if (s.buildContext) {
        o.build = { context: s.buildContext };
        if (s.dockerfile) o.build.dockerfile = s.dockerfile;
      }
      if (s.ports?.length) o.ports = s.ports.filter(Boolean).map(p => String(p));
      if (s.volumes?.length) o.volumes = s.volumes.filter(Boolean);
      if (s.environment?.length && (s.envMode !== 'env_file')) {
        // поддержка формата KEY=VALUE и KEY
        const map = {};
        s.environment.filter(Boolean).forEach(e => {
          const [k, ...rest] = String(e).split('=');
          map[k] = rest.length ? rest.join('=') : '';
        });
        o.environment = map;
      }
      if (s.envMode === 'env_file') {
        const files = (s.envFiles && s.envFiles.length ? s.envFiles : [envFileName || '.env']).filter(Boolean);
        if (files.length === 1) o.env_file = files[0]; else if (files.length > 1) o.env_file = files;
        // Дополнительные переменные из явного списка тоже разрешены
        if (s.environment?.length) {
          const map = {};
          s.environment.filter(Boolean).forEach(e => { const [k, ...rest] = String(e).split('='); map[k] = rest.length ? rest.join('=') : ''; });
          if (Object.keys(map).length) o.environment = map;
        }
      }
      if (s.command) o.command = s.command;
      if (s.restart && s.restart !== 'no') o.restart = s.restart;
      if (s.dependsOn?.length) o.depends_on = s.dependsOn.filter(Boolean);
      if (s.networks?.length) o.networks = s.networks.filter(Boolean);
      if (s.healthcheck?.enabled) {
        const hc = {};
        if (s.healthcheck.test) hc.test = ['CMD-SHELL', s.healthcheck.test];
        if (s.healthcheck.interval) hc.interval = s.healthcheck.interval;
        if (s.healthcheck.timeout) hc.timeout = s.healthcheck.timeout;
        if (Number.isFinite(s.healthcheck.retries)) hc.retries = s.healthcheck.retries;
        o.healthcheck = hc;
      }
      if (s.resources?.cpus || s.resources?.memory) {
        o.deploy = { resources: { limits: {} } };
        if (s.resources.cpus) o.deploy.resources.limits.cpus = String(s.resources.cpus);
        if (s.resources.memory) o.deploy.resources.limits.memory = s.resources.memory;
      }
      if (s.labels?.length) o.labels = s.labels.filter(Boolean);
      if (s.extraHosts?.length) o.extra_hosts = s.extraHosts.filter(Boolean);
      if (s.privileged) o.privileged = true;
      svcObj[s.name] = o;
    });
    if (Object.keys(svcObj).length) obj.services = svcObj;
    const nets = networks.filter(n => n?.name).reduce((acc, n) => ({ ...acc, [n.name]: { driver: n.driver || 'bridge' } }), {});
    if (Object.keys(nets).length) obj.networks = nets;
    if (volumes?.length) {
      obj.volumes = volumes.filter(v => v?.name).reduce((acc, v) => ({ ...acc, [v.name]: { driver: v.driver || 'local' } }), {});
    }
    return obj;
  };

  const generateYAML = () => {
    const obj = buildComposeObject();
    return YAML.stringify(obj);
  };

  const exportZip = async () => {
    const zip = new JSZip();
    const composeContent = generateYAML();
    zip.file('docker-compose.yml', composeContent);

    // собрать .env из всех сервисов (уникальные ключи)
    const envMap = new Map();
    services.forEach(s => (s.environment || []).forEach(e => {
      if (!e) return;
      const idx = String(e).indexOf('=');
      const key = idx === -1 ? String(e) : String(e).slice(0, idx);
      const val = idx === -1 ? '' : String(e).slice(idx + 1);
      if (!envMap.has(key)) envMap.set(key, val);
    }));
    // если есть сохранённый .env — объединяем, не перезаписывая ключи
    if (envFileText) {
      parseEnv(envFileText).forEach(([k,v]) => { if (!envMap.has(k)) envMap.set(k,v); });
    }
    if (envMap.size) {
      const envContent = Array.from(envMap.entries()).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
      const fileName = envFileName || '.env';
      zip.file(fileName, envContent);
    }

    const readme = `Generated by Docker Compose Builder\n\nFiles:\n- docker-compose.yml\n${envMap.size ? '- .env\n' : ''}`;
    zip.file('README.txt', readme);

    const blob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'compose-project.zip';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    try { toast('Экспортирован compose-project.zip', 'ok'); } catch {}
  };

  // простейший парсер .env
  function parseEnv(text) {
    const lines = String(text || '').split(/\r?\n/);
    const entries = [];
    for (const raw of lines) {
      if (!raw || /^\s*#/.test(raw)) continue;
      const m = raw.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith('\'') && v.endsWith('\''))) v = v.slice(1, -1);
      entries.push([m[1], v]);
    }
    return entries;
  }

  // Простая валидация через Ajv по «лайт»‑схеме нашего объекта
  const ajv = new Ajv({ allErrors: true, strict: false });
  const composeLiteSchema = {
    type: 'object',
    properties: {
      version: { type: 'string' },
      services: {
        type: 'object',
        patternProperties: {
          '^[a-zA-Z0-9._-]+$': {
            type: 'object',
            properties: {
              image: { type: 'string' },
              build: {
                type: 'object',
                properties: {
                  context: { type: 'string' },
                  dockerfile: { type: 'string' }
                },
                additionalProperties: true
              },
              ports: { type: 'array', items: { type: 'string' } },
              volumes: { type: 'array', items: { type: 'string' } },
              environment: { type: 'object', additionalProperties: { type: 'string' } },
              env_file: { anyOf: [ { type: 'string' }, { type: 'array', items: { type: 'string' } } ] },
              command: { type: 'string' },
              restart: { type: 'string' },
              depends_on: { type: 'array', items: { type: 'string' } },
              networks: { type: 'array', items: { type: 'string' } },
              healthcheck: { type: 'object' },
              deploy: { type: 'object' },
              labels: { type: 'array', items: { type: 'string' } },
              extra_hosts: { type: 'array', items: { type: 'string' } },
              privileged: { type: 'boolean' }
            },
            additionalProperties: true
          }
        },
        additionalProperties: false
      },
      networks: { type: 'object' },
      volumes: { type: 'object' }
    },
    additionalProperties: true
  };
  const validateAjv = ajv.compile(composeLiteSchema);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generateYAML());
    alert('Docker Compose скопійовано в буфер обміну!');
  };

  const downloadFile = () => {
    const element = document.createElement('a');
    const file = new Blob([generateYAML()], {type: 'text/yaml'});
    element.href = URL.createObjectURL(file);
    element.download = 'docker-compose.yml';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Дополнительные обработчики с тостами
  const handleCopy = () => {
    try {
      navigator.clipboard
        .writeText(generateYAML())
        .then(() => { try { toast('YAML скопирован', 'ok'); } catch {} })
        .catch(() => { try { toast('Не удалось скопировать', 'error'); } catch {} });
    } catch { try { toast('Не удалось скопировать', 'error'); } catch {} }
  };

  const handleDownload = () => {
    try {
      const element = document.createElement('a');
      const file = new Blob([generateYAML()], { type: 'text/yaml' });
      element.href = URL.createObjectURL(file);
      element.download = 'docker-compose.yml';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      try { toast('Скачан docker-compose.yml', 'ok'); } catch {}
    } catch {}
  };

  const importFile = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target.result;
          parseYAML(content);
          alert('Файл успішно імпортовано!');
        } catch (err) {
          alert('Помилка імпорту файлу: ' + err.message);
        }
      };
      reader.readAsText(file);
    }
  };

  const parseYAML = (yaml) => {
    saveToHistory();
    // Проста реалізація парсингу YAML для основних параметрів
    const lines = yaml.split('\n');
    let currentService = null;
    let currentSection = null;
    const newServices = [];
    
    lines.forEach(line => {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('version:')) {
        setVersion(trimmed.split(':')[1].trim().replace(/['"]/g, ''));
      }
      
      if (line.match(/^  \w+:/)) {
        const name = line.match(/^  (\w+):/)[1];
        currentService = {
          id: newServices.length + 1,
          name,
          image: '',
          buildContext: '',
          dockerfile: '',
          ports: [],
          volumes: [],
          environment: [],
          command: '',
          restart: 'no',
          dependsOn: [],
          networks: ['default'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        };
        newServices.push(currentService);
        currentSection = null;
      }
      
      if (currentService && trimmed.startsWith('image:')) {
        currentService.image = trimmed.split(':').slice(1).join(':').trim();
      }
      
      if (currentService && trimmed.startsWith('restart:')) {
        currentService.restart = trimmed.split(':')[1].trim();
      }
      
      if (currentService && trimmed.startsWith('command:')) {
        currentService.command = trimmed.split(':').slice(1).join(':').trim();
      }
      
      if (currentService && trimmed === 'ports:') {
        currentSection = 'ports';
      } else if (currentService && trimmed === 'volumes:') {
        currentSection = 'volumes';
      } else if (currentService && trimmed === 'environment:') {
        currentSection = 'environment';
      } else if (currentService && trimmed.startsWith('env_file:')) {
        currentService.envMode = 'env_file';
        currentService.envFiles = [];
        currentSection = 'envFiles';
        const after = trimmed.replace('env_file:', '').trim();
        if (after) {
          const val = after.replace(/^['"]|['"]$/g, '');
          currentService.envFiles.push(val);
        }
      } else if (currentService && currentSection && trimmed.startsWith('- ')) {
        const value = trimmed.substring(2).replace(/['"]/g, '');
        if (currentSection === 'envFiles') currentService.envFiles.push(value); else currentService[currentSection].push(value);
      }
    });
    
    if (newServices.length > 0) {
      setServices(newServices);
    }
  };

  const saveConfig = () => {
    const name = prompt('Назва конфігурації:');
    if (name) {
      const config = {
        name,
        date: new Date().toISOString(),
        services: JSON.parse(JSON.stringify(services)),
        networks: JSON.parse(JSON.stringify(networks)),
        volumes: JSON.parse(JSON.stringify(volumes)),
        version
      };
      const newConfigs = [...savedConfigs, config];
      setSavedConfigs(newConfigs);
      localStorage.setItem('dockerComposeSavedConfigs', JSON.stringify(newConfigs));
      alert('Конфігурація збережена!');
    }
  };

  const loadConfig = (config) => {
    saveToHistory();
    setServices(JSON.parse(JSON.stringify(config.services)));
    setNetworks(JSON.parse(JSON.stringify(config.networks)));
    setVolumes(JSON.parse(JSON.stringify(config.volumes)));
    setVersion(config.version);
  };

  const deleteConfig = (index) => {
    const newConfigs = savedConfigs.filter((_, i) => i !== index);
    setSavedConfigs(newConfigs);
    localStorage.setItem('dockerComposeSavedConfigs', JSON.stringify(newConfigs));
  };

  const loadTemplate = (template) => {
    saveToHistory();
    if (template === 'webapp') {
      setServices([
        {
          id: 1,
          name: 'web',
          image: 'nginx:alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['80:80'],
          volumes: ['./nginx.conf:/etc/nginx/nginx.conf', './html:/usr/share/nginx/html'],
          environment: [],
          command: '',
          restart: 'unless-stopped',
          dependsOn: ['app'],
          networks: ['frontend'],
          healthcheck: { enabled: true, test: 'CMD curl -f http://localhost/ || exit 1', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '0.5', memory: '512M' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 2,
          name: 'app',
          image: 'node:18-alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['3000:3000'],
          volumes: ['.:/app'],
          environment: ['NODE_ENV=production', 'PORT=3000'],
          command: 'npm start',
          restart: 'unless-stopped',
          dependsOn: ['db'],
          networks: ['frontend', 'backend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '1', memory: '1G' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 3,
          name: 'db',
          image: 'postgres:15-alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['5432:5432'],
          volumes: ['db_data:/var/lib/postgresql/data'],
          environment: ['POSTGRES_PASSWORD=secret', 'POSTGRES_DB=myapp', 'POSTGRES_USER=admin'],
          command: '',
          restart: 'unless-stopped',
          dependsOn: [],
          networks: ['backend'],
          healthcheck: { enabled: true, test: 'CMD-SHELL pg_isready -U admin', interval: '10s', timeout: '5s', retries: 5 },
          resources: { cpus: '1', memory: '2G' },
          labels: [],
          extraHosts: [],
          privileged: false
        }
      ]);
      setNetworks([
        { name: 'frontend', driver: 'bridge' },
        { name: 'backend', driver: 'bridge' }
      ]);
      setVolumes([
        { name: 'db_data', driver: 'local' }
      ]);
    } else if (template === 'wordpress') {
      setServices([
        {
          id: 1,
          name: 'wordpress',
          image: 'wordpress:latest',
          buildContext: '',
          dockerfile: '',
          ports: ['8080:80'],
          volumes: ['./wp-content:/var/www/html/wp-content'],
          environment: ['WORDPRESS_DB_HOST=db', 'WORDPRESS_DB_USER=wordpress', 'WORDPRESS_DB_PASSWORD=secret', 'WORDPRESS_DB_NAME=wordpress'],
          command: '',
          restart: 'unless-stopped',
          dependsOn: ['db'],
          networks: ['default'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 2,
          name: 'db',
          image: 'mysql:8.0',
          buildContext: '',
          dockerfile: '',
          ports: [],
          volumes: ['db_data:/var/lib/mysql'],
          environment: ['MYSQL_ROOT_PASSWORD=secret', 'MYSQL_DATABASE=wordpress', 'MYSQL_USER=wordpress', 'MYSQL_PASSWORD=secret'],
          command: '',
          restart: 'unless-stopped',
          dependsOn: [],
          networks: ['default'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        }
      ]);
      setVolumes([
        { name: 'db_data', driver: 'local' }
      ]);
    } else if (template === 'lamp') {
      setServices([
        {
          id: 1,
          name: 'apache',
          image: 'php:8.2-apache',
          buildContext: '',
          dockerfile: '',
          ports: ['8080:80'],
          volumes: ['./www:/var/www/html'],
          environment: [],
          command: '',
          restart: 'unless-stopped',
          dependsOn: ['mysql'],
          networks: ['default'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 2,
          name: 'mysql',
          image: 'mysql:8.0',
          buildContext: '',
          dockerfile: '',
          ports: ['3306:3306'],
          volumes: ['mysql_data:/var/lib/mysql'],
          environment: ['MYSQL_ROOT_PASSWORD=rootpass', 'MYSQL_DATABASE=mydb', 'MYSQL_USER=user', 'MYSQL_PASSWORD=userpass'],
          command: '',
          restart: 'unless-stopped',
          dependsOn: [],
          networks: ['default'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        }
      ]);
      setVolumes([
        { name: 'mysql_data', driver: 'local' }
      ]);
    } else if (template === 'microservices') {
      setServices([
        {
          id: 1,
          name: 'api-gateway',
          image: 'nginx:alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['80:80'],
          volumes: ['./gateway.conf:/etc/nginx/nginx.conf'],
          environment: [],
          command: '',
          restart: 'unless-stopped',
          dependsOn: ['auth-service', 'user-service'],
          networks: ['frontend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 2,
          name: 'auth-service',
          image: 'node:18-alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['3001:3000'],
          volumes: ['./auth:/app'],
          environment: ['SERVICE_NAME=auth', 'REDIS_HOST=redis'],
          command: 'npm start',
          restart: 'unless-stopped',
          dependsOn: ['redis'],
          networks: ['frontend', 'backend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 3,
          name: 'user-service',
          image: 'node:18-alpine',
          buildContext: '',
          dockerfile: '',
          ports: ['3002:3000'],
          volumes: ['./users:/app'],
          environment: ['SERVICE_NAME=users', 'DB_HOST=postgres'],
          command: 'npm start',
          restart: 'unless-stopped',
          dependsOn: ['postgres'],
          networks: ['frontend', 'backend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 4,
          name: 'redis',
          image: 'redis:alpine',
          buildContext: '',
          dockerfile: '',
          ports: [],
          volumes: ['redis_data:/data'],
          environment: [],
          command: '',
          restart: 'unless-stopped',
          dependsOn: [],
          networks: ['backend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        },
        {
          id: 5,
          name: 'postgres',
          image: 'postgres:15-alpine',
          buildContext: '',
          dockerfile: '',
          ports: [],
          volumes: ['pg_data:/var/lib/postgresql/data'],
          environment: ['POSTGRES_PASSWORD=secret', 'POSTGRES_DB=users'],
          command: '',
          restart: 'unless-stopped',
          dependsOn: [],
          networks: ['backend'],
          healthcheck: { enabled: false, test: '', interval: '30s', timeout: '10s', retries: 3 },
          resources: { cpus: '', memory: '' },
          labels: [],
          extraHosts: [],
          privileged: false
        }
      ]);
      setNetworks([
        { name: 'frontend', driver: 'bridge' },
        { name: 'backend', driver: 'bridge' }
      ]);
      setVolumes([
        { name: 'redis_data', driver: 'local' },
        { name: 'pg_data', driver: 'local' }
      ]);
    }
  };

  const toggleTheme = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('dockerComposeTheme', newMode ? 'dark' : 'light');
    try { document.documentElement.classList.toggle('dark', newMode); } catch {}
  };

  const bgClass = darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100';
  const cardClass = darkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-800';
  const inputClass = darkMode 
    ? 'bg-gray-700 border-gray-600 text-white focus:ring-blue-500' 
    : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-500';

  // Горячие клавиши: Ctrl+S (сохранить), Ctrl+C (копия YAML), Ctrl+Z/Y (undo/redo), Ctrl+E (экспорт ZIP)
  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || '').toLowerCase();
      if (e.ctrlKey && k === 's') { e.preventDefault(); setIsSaveOpen(true); }
      if (e.ctrlKey && k === 'c') { e.preventDefault(); handleCopy(); }
      if (e.ctrlKey && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey && k === 'y') || (e.ctrlKey && e.shiftKey && k === 'z')) { e.preventDefault(); redo(); }
      if (e.ctrlKey && k === 'e') { e.preventDefault(); try { exportZip(); } catch {} }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`min-h-screen ${bgClass} p-6 transition-colors duration-300`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className={`${cardClass} rounded-2xl shadow-xl p-8 mb-6`}>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-4xl font-bold mb-2">🐳 Docker Compose конструктор Pro</h1>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                Повнофункціональний візуальний редактор docker-compose.yml
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={undo}
                disabled={historyIndex <= 0}
                className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Скасувати"
              >
                <Undo size={20} />
              </button>
              <button
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Повторити"
              >
                <Redo size={20} />
              </button>
              <button
                onClick={() => setIsSaveOpen(true)}
                className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                title="Зберегти конфігурацію"
              >
                <Save size={20} />
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                title="Змінити тему"
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mt-4 flex-wrap">
            <label className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer flex items-center gap-2">
              <Upload size={18} />
              Імпорт YAML
              <input type="file" accept=".yml,.yaml" onChange={importFile} className="hidden" />
            </label>
            <label className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer flex items-center gap-2">
              <Upload size={18} />
              Импорт .env
              <input type="file" accept=".env,text/plain" onChange={(e)=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ setEnvFileText(String(r.result||'')); }; r.readAsText(f); }} className="hidden" />
            </label>
            <button onClick={()=>setIsEnvModalOpen(true)} className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">Редактировать .env</button>
            <button onClick={()=>{ const blob=new Blob([envFileText||''],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=envFileName||'.env'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},0); }} className="px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700">Скачать .env</button>
            <button
              onClick={() => loadTemplate('webapp')}
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
            >
              Web App
            </button>
            <button
              onClick={() => loadTemplate('wordpress')}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
            >
              WordPress
            </button>
            <button
              onClick={() => loadTemplate('lamp')}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
            >
              LAMP
            </button>
            <button
              onClick={() => loadTemplate('microservices')}
              className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600"
            >
              Microservices
            </button>
            <button
              onClick={() => setShowNetworkDiagram(!showNetworkDiagram)}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 flex items-center gap-2"
            >
              <Network size={18} />
              {showNetworkDiagram ? 'Сховати' : 'Показати'} діаграму
            </button>
            <button
              onClick={validateConfig}
              className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 flex items-center gap-2"
            >
              <AlertCircle size={18} />
              Валідація
            </button>
            <button onClick={exportZip} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2">Экспорт ZIP</button>
          </div>
        </div>

        {/* Validation errors */}
        {showValidation && (
          <div className={`${cardClass} rounded-xl shadow-lg p-6 mb-6`}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                {validationErrors.length === 0 ? (
                  <>
                    <CheckCircle className="text-green-500" size={24} />
                    Валідація пройшла успішно
                  </>
                ) : (
                  <>
                    <AlertCircle className="text-red-500" size={24} />
                    Знайдено помилок: {validationErrors.length}
                  </>
                )}
              </h3>
              <button onClick={() => setShowValidation(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            {validationErrors.length > 0 && (
              <ul className="space-y-2">
                {validationErrors.map((error, idx) => (
                  <li key={idx} className="text-red-500 flex items-start gap-2">
                    <span>•</span>
                    <span>{error}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Network Diagram */}
        {showNetworkDiagram && (
          <div className={`${cardClass} rounded-xl shadow-lg p-6 mb-6`}>
            <h3 className="text-2xl font-bold mb-4">Діаграма мережі</h3>
            <div className="overflow-x-auto">
              <div className="inline-flex gap-8 p-4">
                {networks.map(network => (
                  <div key={network.name} className="flex flex-col items-center">
                    <div className="bg-blue-500 text-white px-4 py-2 rounded-lg font-bold mb-4">
                      {network.name}
                    </div>
                    <div className="space-y-2">
                      {services
                        .filter(s => s.networks.includes(network.name))
                        .map(service => (
                          <div key={service.id} className="bg-green-500 text-white px-3 py-1 rounded text-sm">
                            {service.name}
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Saved Configs */}
        {savedConfigs.length > 0 && (
          <div className={`${cardClass} rounded-xl shadow-lg p-6 mb-6`}>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <FolderOpen size={20} />
              Збережені конфігурації
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {savedConfigs.map((config, idx) => (
                <div key={idx} className={`border ${darkMode ? 'border-gray-700' : 'border-gray-300'} rounded-lg p-4`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold">{config.name}</h4>
                      <p className="text-sm text-gray-500">
                        {new Date(config.date).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteConfig(idx)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <button
                    onClick={() => loadConfig(config)}
                    className="w-full mt-2 px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                  >
                    Завантажити
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left panel */}
          <div className="space-y-4">
            {/* Settings */}
            <div className={`${cardClass} rounded-xl shadow-lg p-6`}>
              <h2 className="text-2xl font-bold mb-4">Глобальні налаштування</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Версія Compose</label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
                  placeholder="3.8"
                />
              </div>

              <button
                onClick={addService}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 font-medium"
              >
                <Plus size={20} />
                Додати сервіс
              </button>
            </div>

            {/* Networks */}
            <div className={`${cardClass} rounded-xl shadow-lg p-6`}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">Мережі (Networks)</h3>
                <button
                  onClick={addNetwork}
                  className="text-sm px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  + Додати
                </button>
              </div>
              <div className="space-y-3">
                {networks.map((network, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={network.name}
                      onChange={(e) => updateNetwork(idx, 'name', e.target.value)}
                      className={`flex-1 px-3 py-2 border rounded-lg ${inputClass}`}
                      placeholder="network_name"
                    />
                    <select
                      value={network.driver}
                      onChange={(e) => updateNetwork(idx, 'driver', e.target.value)}
                      className={`px-3 py-2 border rounded-lg ${inputClass}`}
                    >
                      <option value="bridge">bridge</option>
                      <option value="host">host</option>
                      <option value="overlay">overlay</option>
                      <option value="none">none</option>
                    </select>
                    {networks.length > 1 && (
                      <button
                        onClick={() => deleteNetwork(idx)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Volumes */}
            <div className={`${cardClass} rounded-xl shadow-lg p-6`}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">Volumes</h3>
                <button
                  onClick={addVolume}
                  className="text-sm px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  + Додати
                </button>
              </div>
              <div className="space-y-3">
                {volumes.map((volume, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={volume.name}
                      onChange={(e) => updateVolume(idx, 'name', e.target.value)}
                      className={`flex-1 px-3 py-2 border rounded-lg ${inputClass}`}
                      placeholder="volume_name"
                    />
                    <select
                      value={volume.driver}
                      onChange={(e) => updateVolume(idx, 'driver', e.target.value)}
                      className={`px-3 py-2 border rounded-lg ${inputClass}`}
                    >
                      <option value="local">local</option>
                      <option value="nfs">nfs</option>
                    </select>
                    <button
                      onClick={() => deleteVolume(idx)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Services */}
            <div className="space-y-4 max-h-[800px] overflow-y-auto">
              {services.map((service, serviceIndex) => (
                <ServiceEditor
                  key={service.id}
                  service={service}
                  services={services}
                  networks={networks}
                  popularImages={popularImages}
                  darkMode={darkMode}
                  inputClass={inputClass}
                  cardClass={cardClass}
                  onUpdate={updateService}
                  onDelete={deleteService}
                  onDuplicate={duplicateService}
                  onMove={moveService}
                  onAddArrayItem={addArrayItem}
                  onUpdateArrayItem={updateArrayItem}
                  onRemoveArrayItem={removeArrayItem}
                  isFirst={serviceIndex === 0}
                  isLast={serviceIndex === services.length - 1}
                />
              ))}
            </div>
          </div>

          {/* Right panel - YAML Preview */}
          <div className="lg:sticky lg:top-6 h-fit">
            <div className={`${darkMode ? 'bg-gray-900' : 'bg-gray-900'} rounded-xl shadow-lg p-6`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-white">docker-compose.yml</h2>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                    title="Копіювати"
                  >
                    <Copy size={18} />
                  </button>
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                    title="Завантажити"
                  >
                    <Download size={18} />
                  </button>
                </div>
              </div>
              <pre className="bg-gray-800 text-green-400 p-4 rounded-lg overflow-x-auto text-sm font-mono max-h-[800px] overflow-y-auto">
                {generateYAML()}
              </pre>
            </div>
          </div>
        </div>
      </div>
      {isSaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className={`w-full max-w-md rounded-xl border shadow-xl p-6 ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <h3 className="text-lg font-semibold mb-3">Сохранить конфигурацию</h3>
            <label className="block text-sm mb-1 opacity-80">Название</label>
            <input
              autoFocus
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') performSave(); if (e.key === 'Escape') setIsSaveOpen(false); }}
              className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'border-gray-700 bg-slate-900 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`}
              placeholder="например: staging-frontend"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button className={`px-4 py-2 rounded-lg border ${darkMode ? 'border-slate-600' : 'border-slate-300'}`} onClick={() => setIsSaveOpen(false)}>Отмена</button>
              <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white disabled:opacity-50" onClick={() => performSave()} disabled={!saveName.trim()}>Сохранить</button>
            </div>
          </div>
        </div>
      )}
      {isEnvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className={`w-full max-w-2xl rounded-xl border shadow-xl p-6 ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'}`}>
            <h3 className="text-lg font-semibold mb-3">.env файл</h3>
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div className="col-span-2">
                <label className="block text-sm mb-1 opacity-80">Имя файла</label>
                <input type="text" value={envFileName} onChange={(e)=>setEnvFileName(e.target.value)} className={`w-full px-3 py-2 border rounded-lg ${darkMode ? 'border-gray-700 bg-slate-900 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
              </div>
              <div className="flex items-end">
                <button onClick={()=>{ const blob=new Blob([envFileText||''],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=envFileName||'.env'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},0); }} className="px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700">Скачать</button>
              </div>
            </div>
            <textarea value={envFileText} onChange={(e)=>setEnvFileText(e.target.value)} className={`w-full h-80 px-3 py-2 border rounded-lg font-mono ${darkMode ? 'border-gray-700 bg-slate-900 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} placeholder="FOO=bar
PORT=8080" />
            <div className="mt-4 flex justify-end gap-2">
              <button className={`px-4 py-2 rounded-lg border ${darkMode ? 'border-slate-600' : 'border-slate-300'}`} onClick={()=>setIsEnvModalOpen(false)}>Закрыть</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Service Editor Component
function ServiceEditor({ 
  service, 
  services, 
  networks, 
  popularImages, 
  darkMode, 
  inputClass, 
  cardClass,
  onUpdate, 
  onDelete, 
  onDuplicate,
  onMove,
  onAddArrayItem, 
  onUpdateArrayItem, 
  onRemoveArrayItem,
  isFirst,
  isLast
}) {
  const [expanded, setExpanded] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div className={`${cardClass} rounded-xl shadow-lg p-6`}>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xl font-bold"
          >
            {expanded ? '▼' : '▶'}
          </button>
          <h3 className="text-xl font-bold">{service.name}</h3>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onMove(service.id, 'up')}
            disabled={isFirst}
            className="text-blue-500 hover:text-blue-700 disabled:opacity-30"
            title="Вгору"
          >
            ▲
          </button>
          <button
            onClick={() => onMove(service.id, 'down')}
            disabled={isLast}
            className="text-blue-500 hover:text-blue-700 disabled:opacity-30"
            title="Вниз"
          >
            ▼
          </button>
          <button
            onClick={() => onDuplicate(service.id)}
            className="text-blue-500 hover:text-blue-700"
            title="Дублювати"
          >
            <CopyIcon size={20} />
          </button>
          <button
            onClick={() => onDelete(service.id)}
            className="text-red-500 hover:text-red-700"
            title="Видалити"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3">
          {/* Basic settings */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Назва сервісу *</label>
              <input
                type="text"
                value={service.name}
                onChange={(e) => onUpdate(service.id, 'name', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Restart Policy</label>
              <select
                value={service.restart}
                onChange={(e) => onUpdate(service.id, 'restart', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
              >
                <option value="no">no</option>
                <option value="always">always</option>
                <option value="on-failure">on-failure</option>
                <option value="unless-stopped">unless-stopped</option>
              </select>
            </div>
          </div>

          {/* Image or Build */}
          <div>
            <label className="block text-sm font-medium mb-1">Image</label>
            <input
              type="text"
              value={service.image}
              onChange={(e) => onUpdate(service.id, 'image', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
              placeholder="nginx:alpine"
              list={`images-${service.id}`}
            />
            <datalist id={`images-${service.id}`}>
              {popularImages.map(img => (
                <option key={img} value={img} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Build Context</label>
              <input
                type="text"
                value={service.buildContext}
                onChange={(e) => onUpdate(service.id, 'buildContext', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
                placeholder="./app"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Dockerfile</label>
              <input
                type="text"
                value={service.dockerfile}
                onChange={(e) => onUpdate(service.id, 'dockerfile', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
                placeholder="Dockerfile"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Command</label>
            <input
              type="text"
              value={service.command}
              onChange={(e) => onUpdate(service.id, 'command', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
              placeholder="npm start"
            />
          </div>

          {/* Arrays: Ports, Volumes, Environment */}
          <ArrayField
            label="Ports"
            items={service.ports}
            serviceId={service.id}
            field="ports"
            placeholder="8080:80"
            inputClass={inputClass}
            onAdd={onAddArrayItem}
            onUpdate={onUpdateArrayItem}
            onRemove={onRemoveArrayItem}
          />

          <ArrayField
            label="Volumes"
            items={service.volumes}
            serviceId={service.id}
            field="volumes"
            placeholder="./data:/app/data"
            inputClass={inputClass}
            onAdd={onAddArrayItem}
            onUpdate={onUpdateArrayItem}
            onRemove={onRemoveArrayItem}
          />

          <ArrayField
            label="Environment"
            items={service.environment}
            serviceId={service.id}
            field="environment"
            placeholder="NODE_ENV=production"
            inputClass={inputClass}
            onAdd={onAddArrayItem}
            onUpdate={onUpdateArrayItem}
            onRemove={onRemoveArrayItem}
          />

          {/* Env source selector */}
          <div>
            <label className="block text-sm font-medium mb-1">Env Source</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={service.envMode || 'inline'}
                onChange={(e) => onUpdate(service.id, 'envMode', e.target.value)}
                className={`px-3 py-2 border rounded-lg ${inputClass}`}
              >
                <option value="inline">Inline (environment)</option>
                <option value="env_file">env_file (.env)</option>
              </select>
              { (service.envMode === 'env_file') && (
                <input
                  type="text"
                  value={(service.envFiles && service.envFiles.join(', ')) || envFileName}
                  onChange={(e) => onUpdate(service.id, 'envFiles', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                  className={`px-3 py-2 border rounded-lg ${inputClass}`}
                  placeholder=".env or list: .env,.env.local"
                />
              )}
            </div>
          </div>

          {/* Depends On */}
          <div>
            <label className="block text-sm font-medium mb-1">Depends On</label>
          <div className="space-y-2">
            {service.dependsOn.map((dep, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={dep}
                    onChange={(e) => onUpdateArrayItem(service.id, 'dependsOn', idx, e.target.value)}
                    className={`flex-1 px-3 py-2 border rounded-lg ${inputClass}`}
                  >
                    <option value="">-- Виберіть сервіс --</option>
                    {services.filter(s => s.id !== service.id).map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => onRemoveArrayItem(service.id, 'dependsOn', idx)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => onAddArrayItem(service.id, 'dependsOn')}
                className="text-sm text-blue-500 hover:text-blue-700"
              >
                + Додати залежність
              </button>
            </div>
          </div>

          {/* Networks */}
          <div>
            <label className="block text-sm font-medium mb-1">Networks</label>
            <div className="flex flex-wrap gap-2">
              {networks.map(network => (
                <label key={network.name} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={service.networks.includes(network.name)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onUpdate(service.id, 'networks', [...service.networks, network.name]);
                      } else {
                        onUpdate(service.id, 'networks', service.networks.filter(n => n !== network.name));
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{network.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Advanced Settings Toggle */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
          >
            {showAdvanced ? <EyeOff size={18} /> : <Eye size={18} />}
            {showAdvanced ? 'Сховати' : 'Показати'} розширені налаштування
          </button>

          {/* Advanced Settings */}
          {showAdvanced && (
            <div className="space-y-3 pt-3 border-t border-gray-300">
              {/* Healthcheck */}
              <div>
                <label className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={service.healthcheck.enabled}
                    onChange={(e) => onUpdate(service.id, 'healthcheck', {
                      ...service.healthcheck,
                      enabled: e.target.checked
                    })}
                    className="rounded"
                  />
                  <span className="font-medium">Healthcheck</span>
                </label>
                {service.healthcheck.enabled && (
                  <div className="space-y-2 ml-6">
                    <input
                      type="text"
                      value={service.healthcheck.test}
                      onChange={(e) => onUpdate(service.id, 'healthcheck', {
                        ...service.healthcheck,
                        test: e.target.value
                      })}
                      className={`w-full px-3 py-2 border rounded-lg ${inputClass}`}
                      placeholder="CMD curl -f http://localhost/ || exit 1"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={service.healthcheck.interval}
                        onChange={(e) => onUpdate(service.id, 'healthcheck', {
                          ...service.healthcheck,
                          interval: e.target.value
                        })}
                        className={`px-3 py-2 border rounded-lg ${inputClass}`}
                        placeholder="Interval: 30s"
                      />
                      <input
                        type="text"
                        value={service.healthcheck.timeout}
                        onChange={(e) => onUpdate(service.id, 'healthcheck', {
                          ...service.healthcheck,
                          timeout: e.target.value
                        })}
                        className={`px-3 py-2 border rounded-lg ${inputClass}`}
                        placeholder="Timeout: 10s"
                      />
                      <input
                        type="number"
                        value={service.healthcheck.retries}
                        onChange={(e) => onUpdate(service.id, 'healthcheck', {
                          ...service.healthcheck,
                          retries: parseInt(e.target.value)
                        })}
                        className={`px-3 py-2 border rounded-lg ${inputClass}`}
                        placeholder="Retries: 3"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Resources */}
              <div>
                <label className="block text-sm font-medium mb-2">Resource Limits</label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={service.resources.cpus}
                    onChange={(e) => onUpdate(service.id, 'resources', {
                      ...service.resources,
                      cpus: e.target.value
                    })}
                    className={`px-3 py-2 border rounded-lg ${inputClass}`}
                    placeholder="CPUs: 0.5"
                  />
                  <input
                    type="text"
                    value={service.resources.memory}
                    onChange={(e) => onUpdate(service.id, 'resources', {
                      ...service.resources,
                      memory: e.target.value
                    })}
                    className={`px-3 py-2 border rounded-lg ${inputClass}`}
                    placeholder="Memory: 512M"
                  />
                </div>
              </div>

              {/* Labels */}
              <ArrayField
                label="Labels"
                items={service.labels}
                serviceId={service.id}
                field="labels"
                placeholder="traefik.enable=true"
                inputClass={inputClass}
                onAdd={onAddArrayItem}
                onUpdate={onUpdateArrayItem}
                onRemove={onRemoveArrayItem}
              />

              {/* Extra Hosts */}
              <ArrayField
                label="Extra Hosts"
                items={service.extraHosts}
                serviceId={service.id}
                field="extraHosts"
                placeholder="somehost:192.168.1.100"
                inputClass={inputClass}
                onAdd={onAddArrayItem}
                onUpdate={onUpdateArrayItem}
                onRemove={onRemoveArrayItem}
              />

              {/* Privileged */}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={service.privileged}
                  onChange={(e) => onUpdate(service.id, 'privileged', e.target.checked)}
                  className="rounded"
                />
                <span className="font-medium">Privileged Mode</span>
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Array Field Component
function ArrayField({ label, items, serviceId, field, placeholder, inputClass, onAdd, onUpdate, onRemove }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {items.map((item, idx) => (
        <div key={idx} className="flex gap-2 mb-2">
          <input
            type="text"
            value={item}
            onChange={(e) => onUpdate(serviceId, field, idx, e.target.value)}
            className={`flex-1 px-3 py-2 border rounded-lg ${inputClass}`}
            placeholder={placeholder}
          />
          <button
            onClick={() => onRemove(serviceId, field, idx)}
            className="text-red-500 hover:text-red-700"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <button
        onClick={() => onAdd(serviceId, field)}
        className="text-sm text-blue-500 hover:text-blue-700"
      >
        + Додати {label.toLowerCase()}
      </button>
    </div>
  );
}
