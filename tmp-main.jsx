import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  Plus, Download, Copy, Trash2, Boxes, Settings, Network, Link2, UploadCloud,
  Sun, Moon, HeartPulse, CheckCircle2, X, Globe, FileText, Dock
} from 'lucide-react'
import './style.css'

function useComposeState() {
  const [version, setVersion] = React.useState('3.9')
  const [networks, setNetworks] = React.useState([])
  const [services, setServices] = React.useState([])
  const [theme, setTheme] = React.useState(() => localStorage.getItem('theme') || 'dark')

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const addService = React.useCallback((init = {}) => {
    const svc = {
      id: crypto.randomUUID(),
      name: init.name || '',
      mode: init.mode || 'image',
      image: init.image || '',
      build: { context: init.context || '', dockerfile: init.dockerfile || '' },
      container_name: init.container_name || '',
      command: init.command || '',
      restart: init.restart || '',
      ports: [...(init.ports || [])],
      env: Object.entries(init.env || {}).map(([k, v]) => ({ key: k, value: String(v) })),
      volumes: [...(init.volumes || [])],
      depends_on: [...(init.depends_on || [])],
      networks: [...(init.networks || [])],
      healthcheck: init.healthcheck || null,
      dfTemplate: '',
    }
    setServices(s => [...s, svc])
  }, [])

  const addPreset = React.useCallback((key) => {
    const p = PRESETS[key]
    if (!p) return
    addService(p())
  }, [addService])

  const updateService = React.useCallback((id, patch) => {
    setServices(prev => prev.map(s => (s.id === id ? { ...s, ...patch } : s)))
  }, [])

  const removeService = React.useCallback(id => setServices(prev => prev.filter(s => s.id !== id)), [])

  const duplicateService = React.useCallback(id => {
    setServices(prev => {
      const s = prev.find(x => x.id === id)
      if (!s) return prev
      const copy = JSON.parse(JSON.stringify(s))
      copy.id = crypto.randomUUID()
      copy.name = (copy.name || 'svc') + '-copy'
      return [...prev, copy]
    })
  }, [])

  return { version, setVersion, networks, setNetworks, services, setServices, addService, updateService, removeService, duplicateService, addPreset, theme, setTheme }
}

function Button({ children, className = 'btn', ...rest }) {
  return <button className={className} {...rest}>{children}</button>
}

function IconButton({ title, children, className = 'btn icon', ...rest }) {
  return <button className={className} title={title} {...rest}>{children}</button>
}

function Toolbar({ onAddService, onDownload, onCopy, theme, setTheme, onAddPreset }) {
  const [preset, setPreset] = React.useState('')
  return (
    <div className="actions toolbar">
      <Button onClick={onAddService}><Plus size={16}/> Р”РѕР±Р°РІРёС‚СЊ СЃРµСЂРІРёСЃ</Button>
      <div className="preset-picker">
        <select className="preset" value={preset} onChange={e => setPreset(e.target.value)}>
          <option value="">вЂ” РїСЂРµСЃРµС‚ СЃРµСЂРІРёСЃР° вЂ”</option>
          <option value="postgres">Postgres</option>
          <option value="mysql">MySQL</option>
          <option value="redis">Redis</option>
          <option value="mongo">MongoDB</option>
          <option value="rabbitmq">RabbitMQ</option>
          <option value="nginx">Nginx</option>
        </select>
        <Button onClick={() => preset && (onAddPreset(preset), setPreset(''))}><Boxes size={16}/> Р”РѕР±Р°РІРёС‚СЊ РїСЂРµСЃРµС‚</Button>
      </div>
      <Button className="btn primary" onClick={onDownload}><Download size={16}/> РЎРєР°С‡Р°С‚СЊ compose.yml</Button>
      <Button onClick={onCopy}><Copy size={16}/> РљРѕРїРёСЂРѕРІР°С‚СЊ YAML</Button>
      <Button className="btn ghost theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        {theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}
        РўРµРјР°
      </Button>
    </div>
  )
}

function TagInput({ value = [], onChange, placeholder }) {
  const [input, setInput] = React.useState('')
  const add = (v) => {
    const t = (v ?? input).trim()
    if (!t) return
    const next = Array.from(new Set([...(value||[]), t]))
    onChange(next)
    setInput('')
  }
  const remove = (name) => onChange((value||[]).filter(n => n !== name))
  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
    if (e.key === 'Backspace' && !input && value?.length) remove(value[value.length-1])
  }
  return (
    <div className="chips" onClick={() => document.getElementById('chips-input')?.focus()}>
      {value?.map(n => (
        <span className="chip" key={n}>{n}<button className="x" title="РЈРґР°Р»РёС‚СЊ" onClick={() => remove(n)}><X size={14}/></button></span>
      ))}
      <input id="chips-input" value={input} placeholder={placeholder} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown} />
    </div>
  )
}

function ProjectPanel({ version, setVersion, networks, setNetworks }) {
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>РџСЂРѕРµРєС‚</h2>
        <span title="РЎРµС‚Рё РїСЂРѕРµРєС‚Р°"><Globe size={18}/></span>
      </div>
      <div className="field-row">
        <label>Compose version</label>
        <select value={version} onChange={e => setVersion(e.target.value)}>
          <option value="3.9">3.9</option>
          <option value="3.8">3.8</option>
          <option value="">(Р±РµР· version)</option>
        </select>
      </div>
      <div className="field-row">
        <label>РЎРµС‚Рё (С‡РµСЂРµР· Р·Р°РїСЏС‚СѓСЋ)</label>
        <TagInput value={networks} onChange={setNetworks} placeholder="frontend, backend" />
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return <div className="field"><label>{label}</label>{children}</div>
}

function ListEditor({ title, items, placeholder, onAdd, onChangeItem, onRemoveItem, addLabel = '+ РґРѕР±Р°РІРёС‚СЊ' }) {
  return (
    <div className="list">
      <div className="list-head"><label>{title}</label><button onClick={onAdd}>{addLabel}</button></div>
      <div className="items">
        {items.map((val, idx) => (
          <div className="one" key={idx}>
            <input value={val} placeholder={placeholder} onChange={e => onChangeItem(idx, e.target.value)} />
            <button className="remove" onClick={() => onRemoveItem(idx)}><Trash2 size={14}/></button>
          </div>
        ))}
      </div>
    </div>
  )
}

function KVEditor({ title, items, onAdd, onChangeItem, onRemoveItem }) {
  return (
    <div className="list">
      <div className="list-head"><label>{title}</label><button onClick={onAdd}>+ env</button></div>
      <div className="items">
        {items.map((kv, idx) => (
          <div className="kv" key={idx}>
            <input value={kv.key} placeholder="KEY" onChange={e => onChangeItem(idx, { ...kv, key: e.target.value })} />
            <input value={kv.value} placeholder="VALUE" onChange={e => onChangeItem(idx, { ...kv, value: e.target.value })} />
            <button className="remove" onClick={() => onRemoveItem(idx)}><Trash2 size={14}/></button>
          </div>
        ))}
      </div>
    </div>
  )
}

function Healthcheck({ value, onChange }) {
  const hc = value || { test: '', shell: true, interval: '30s', timeout: '5s', retries: 3, start_period: '' }
  return (
    <div className="list">
      <div className="list-head"><label><HeartPulse size={14}/> Healthcheck</label></div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        <Field label="РўРёРї">
          <select value={hc.shell ? 'shell' : 'cmd'} onChange={e => onChange({ ...hc, shell: e.target.value === 'shell' })}>
            <option value="shell">CMD-SHELL</option>
            <option value="cmd">CMD</option>
          </select>
        </Field>
        <Field label="Test">
          <input value={hc.test} placeholder={hc.shell ? 'curl -f http://localhost:80 || exit 1' : 'curl -f http://localhost:80'} onChange={e => onChange({ ...hc, test: e.target.value })} />
        </Field>
        <Field label="РћС‚РєР»СЋС‡РёС‚СЊ">
          <select value={hc.disable ? '1' : '0'} onChange={e => onChange({ ...hc, disable: e.target.value === '1' })}>
            <option value="0">РќРµС‚</option>
            <option value="1">Р”Р°</option>
          </select>
        </Field>
        <Field label="interval"><input value={hc.interval} onChange={e => onChange({ ...hc, interval: e.target.value })} placeholder="30s"/></Field>
        <Field label="timeout"><input value={hc.timeout} onChange={e => onChange({ ...hc, timeout: e.target.value })} placeholder="5s"/></Field>
        <Field label="retries"><input type="number" value={hc.retries ?? ''} onChange={e => onChange({ ...hc, retries: Number(e.target.value||0) })} placeholder="3"/></Field>
        <Field label="start_period"><input value={hc.start_period || ''} onChange={e => onChange({ ...hc, start_period: e.target.value })} placeholder=""/></Field>
      </div>
    </div>
  )
}

function DockerfileBlock({ svc }) {
  const [open, setOpen] = React.useState(false)
  const [tpl, setTpl] = React.useState('')
  const preview = dockerfileFor(tpl)
  return (
    <div className="dockerfile">
      <div className="list-head" style={{ marginTop: 8 }}>
        <Button title="Dockerfile" className="btn ghost" onClick={() => setOpen(v => !v)}><CheckCircle2 size={16}/> Dockerfile</Button>
      </div>
      {open && (
        <div>
          <div className="grid">
            <Field label="РЁР°Р±Р»РѕРЅ">
              <select value={tpl} onChange={e => setTpl(e.target.value)}>
                <option value="">вЂ” РЅРµ РёСЃРїРѕР»СЊР·РѕРІР°С‚СЊ С€Р°Р±Р»РѕРЅ</option>
                <option value="node">Node.js</option>
                <option value="python">Python</option>
                <option value="go">Go</option>
                <option value="java">Java (JAR)</option>
                <option value="nginx">Nginx (СЃС‚Р°С‚РёРє)</option>
              </select>
            </Field>
            <Field label="Р¤Р°Р№Р»">
              <Button onClick={() => downloadFile(svc.build.dockerfile || 'Dockerfile', preview)}><Download size={16}/> РЎРєР°С‡Р°С‚СЊ Dockerfile</Button>
            </Field>
          </div>
          <textarea className="df-preview" readOnly value={preview} />
        </div>
      )}
    </div>
  )
}

function ServiceCard({ svc, allServices, onChange, onRemove, onDuplicate }) {
  const set = patch => onChange({ ...svc, ...patch })
  const setBuild = patch => set({ build: { ...svc.build, ...patch } })
  const isImage = svc.mode === 'image'
  const others = allServices.filter(s => s.id !== svc.id && s.name)
  return (
    <div className="service">
      <div className="service-head">
        <input className="svc-name" placeholder="РРјСЏ СЃРµСЂРІРёСЃР° (РЅР°РїСЂРёРјРµСЂ, api)" value={svc.name} onChange={e => set({ name: e.target.value })} />
        <div className="service-actions">
          <Button title="Р”СѓР±Р»РёСЂРѕРІР°С‚СЊ" className="btn ghost" onClick={onDuplicate}><Boxes size={16}/> Р”СѓР±Р»РёСЂРѕРІР°С‚СЊ</Button>
          <Button title="РЈРґР°Р»РёС‚СЊ" className="btn danger" onClick={onRemove}><Trash2 size={16}/> РЈРґР°Р»РёС‚СЊ</Button>
        </div>
      </div>

      <div className="grid">
        <Field label="Р РµР¶РёРј">
          <select value={svc.mode} onChange={e => set({ mode: e.target.value })}>
            <option value="image">Image</option>
            <option value="build">Build</option>
          </select>
        </Field>
        {isImage ? (
          <Field label="Image"><input value={svc.image} placeholder="nginx:alpine" onChange={e => set({ image: e.target.value })} /></Field>
        ) : (
          <>
            <Field label="Build context"><input value={svc.build.context} placeholder="./app" onChange={e => setBuild({ context: e.target.value })} /></Field>
            <Field label="Dockerfile"><input value={svc.build.dockerfile} placeholder="Dockerfile" onChange={e => setBuild({ dockerfile: e.target.value })} /></Field>
          </>
        )}
        <Field label="Container name"><input value={svc.container_name} placeholder="РћРїС†РёРѕРЅР°Р»СЊРЅРѕ" onChange={e => set({ container_name: e.target.value })} /></Field>
        <Field label="Command"><input value={svc.command} placeholder="npm start | gunicorn app:app" onChange={e => set({ command: e.target.value })} /></Field>
        <Field label="Restart">
          <select value={svc.restart} onChange={e => set({ restart: e.target.value })}>
            <option value="">вЂ”</option>
            <option>no</option>
            <option>always</option>
            <option>on-failure</option>
            <option>unless-stopped</option>
          </select>
        </Field>
      </div>

      <ListEditor title={<><Link2 size={14}/> РџРѕСЂС‚С‹</>} items={svc.ports} placeholder="HOST:CONTAINER[/proto]"
        onAdd={() => set({ ports: [...svc.ports, ''] })}
        onChangeItem={(i, v) => set({ ports: svc.ports.map((x, idx) => idx === i ? v : x) })}
        onRemoveItem={i => set({ ports: svc.ports.filter((_, idx) => idx !== i) })}
        addLabel={<><Plus size={14}/> РїРѕСЂС‚</>}
      />

      <KVEditor title={<><Settings size={14}/> РџРµСЂРµРјРµРЅРЅС‹Рµ РѕРєСЂСѓР¶РµРЅРёСЏ</>} items={svc.env}
        onAdd={() => set({ env: [...svc.env, { key: '', value: '' }] })}
        onChangeItem={(i, kv) => set({ env: svc.env.map((x, idx) => idx === i ? kv : x) })}
        onRemoveItem={i => set({ env: svc.env.filter((_, idx) => idx !== i) })}
      />

      <ListEditor title={<><UploadCloud size={14}/> РўРѕРјР° (host:container[:mode])</>} items={svc.volumes} placeholder="host:container[:mode]"
        onAdd={() => set({ volumes: [...svc.volumes, ''] })}
        onChangeItem={(i, v) => set({ volumes: svc.volumes.map((x, idx) => idx === i ? v : x) })}
        onRemoveItem={i => set({ volumes: svc.volumes.filter((_, idx) => idx !== i) })}
        addLabel={<><Plus size={14}/> С‚РѕРј</>}
      />

      <div className="list">
        <div className="list-head"><label><Network size={14}/> Р—Р°РІРёСЃРёРјРѕСЃС‚Рё (depends_on)</label></div>
        <div className="items depends">
          {others.length ? others.map(o => (
            <label key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={svc.depends_on.includes(o.name)} onChange={e => {
                const checked = e.target.checked
                set({ depends_on: checked ? Array.from(new Set([...(svc.depends_on||[]), o.name])) : svc.depends_on.filter(n => n !== o.name) })
              }} />
              {o.name}
            </label>
          )) : 'РќРµС‚ РґРѕСЃС‚СѓРїРЅС‹С… СЃРµСЂРІРёСЃРѕРІ'}
        </div>
      </div>

      <div className="list">
        <div className="list-head"><label><Network size={14}/> РЎРµС‚Рё</label></div>
        <TagInput value={svc.networks||[]} onChange={(arr) => set({ networks: arr })} placeholder="frontend, backend" />
      </div>

      <Healthcheck value={svc.healthcheck} onChange={(hc) => set({ healthcheck: hc })} />

      <DockerfileBlock svc={svc} />
    </div>
  )
}

function App() {
  const state = useComposeState()
  React.useEffect(() => {
    if (state.services.length === 0)
      state.addService({ name: 'app', image: 'nginx:alpine', ports: ['8080:80'] })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const composeObj = buildComposeObject(state)
  const yaml = dumpYAML(composeObj) + '\n'

  return (
    <>
      <header className="app-header">
        <div className="brand" title="Docker Compose Builder"><Dock size={18}/><h1>Docker Compose Builder</h1></div>
        <Toolbar
          onAddService={() => state.addService({})}
          onDownload={() => downloadFile('docker-compose.yml', yaml)}
          onCopy={() => copyToClipboard(yaml)}
          theme={state.theme}
          setTheme={state.setTheme}
          onAddPreset={state.addPreset}
        />
      </header>
      <main className="layout">
        <section className="left">
          <ProjectPanel version={state.version} setVersion={state.setVersion} networks={state.networks} setNetworks={state.setNetworks} />
          {state.services.map(svc => (
            <ServiceCard key={svc.id} svc={svc} allServices={state.services}
              onChange={(next) => state.updateService(svc.id, next)}
              onRemove={() => state.removeService(svc.id)}
              onDuplicate={() => state.duplicateService(svc.id)}
            />
          ))}
        </section>
        <section className="right">
          <div className="panel">
            <div className="panel-head">
              <h2><FileText size={16}/> РџСЂРµРґРїСЂРѕСЃРјРѕС‚СЂ docker-compose.yml</h2>
              <div className="actions">
                <Button className="btn ghost" onClick={() => copyToClipboard(yaml)} title="РљРѕРїРёСЂРѕРІР°С‚СЊ"><Copy size={16}/> РљРѕРїРёСЂРѕРІР°С‚СЊ</Button>
                <Button className="btn primary" onClick={() => downloadFile('docker-compose.yml', yaml)} title="РЎРєР°С‡Р°С‚СЊ"><Download size={16}/> РЎРєР°С‡Р°С‚СЊ</Button>
              </div>
            </div>
            <textarea id="yaml-preview" readOnly spellCheck={false} value={yaml} />
          </div>
        </section>
      </main>
    </>
  )
}

// Presets
const PRESETS = {
  postgres: () => ({
    name: 'postgres', image: 'postgres:16-alpine',
    ports: ['5432:5432'],
    env: { POSTGRES_USER: 'postgres', POSTGRES_PASSWORD: 'postgres', POSTGRES_DB: 'app' },
    volumes: ['./.data/postgres:/var/lib/postgresql/data']
  }),
  mysql: () => ({
    name: 'mysql', image: 'mysql:8',
    ports: ['3306:3306'],
    env: { MYSQL_ROOT_PASSWORD: 'root', MYSQL_DATABASE: 'app', MYSQL_USER: 'app', MYSQL_PASSWORD: 'app' },
    volumes: ['./.data/mysql:/var/lib/mysql']
  }),
  redis: () => ({ name: 'redis', image: 'redis:7-alpine', ports: ['6379:6379'] }),
  mongo: () => ({ name: 'mongo', image: 'mongo:7', ports: ['27017:27017'], volumes: ['./.data/mongo:/data/db'] }),
  rabbitmq: () => ({ name: 'rabbitmq', image: 'rabbitmq:3-management', ports: ['5672:5672', '15672:15672'] }),
  nginx: () => ({ name: 'nginx', image: 'nginx:alpine', ports: ['8080:80'] }),
}

// Compose helpers
function splitCSV(val) { return val.split(',').map(s => s.trim()).filter(Boolean) }

function buildComposeObject(state) {
  const services = {}
  for (const svc of state.services) {
    if (!svc.name) continue
    const out = {}
    if (svc.mode === 'image' && svc.image) out.image = svc.image
    if (svc.mode === 'build' && svc.build?.context) {
      out.build = { context: svc.build.context }
      if (svc.build.dockerfile) out.build.dockerfile = svc.build.dockerfile
    }
    if (svc.container_name) out.container_name = svc.container_name
    if (svc.command) out.command = svc.command
    if (svc.restart) out.restart = svc.restart
    const ports = (svc.ports || []).filter(Boolean); if (ports.length) out.ports = ports
    const env = Object.fromEntries((svc.env || []).filter(e => e.key).map(e => [e.key, e.value ?? ''])); if (Object.keys(env).length) out.environment = env
    const volumes = (svc.volumes || []).filter(Boolean); if (volumes.length) out.volumes = volumes
    const depends = (svc.depends_on || []).filter(Boolean); if (depends.length) out.depends_on = depends
    const nets = (svc.networks || []).filter(Boolean); if (nets.length) out.networks = nets
    if (svc.healthcheck) {
      const hc = {}
      if (svc.healthcheck.disable) hc.disable = true
      else if (svc.healthcheck.test) {
        hc.test = svc.healthcheck.shell
          ? [ 'CMD-SHELL', svc.healthcheck.test ]
          : [ 'CMD', ...svc.healthcheck.test.split(' ').filter(Boolean) ]
      }
      if (svc.healthcheck.interval) hc.interval = svc.healthcheck.interval
      if (svc.healthcheck.timeout) hc.timeout = svc.healthcheck.timeout
      if (Number.isFinite(svc.healthcheck.retries)) hc.retries = svc.healthcheck.retries
      if (svc.healthcheck.start_period) hc.start_period = svc.healthcheck.start_period
      if (Object.keys(hc).length) out.healthcheck = hc
    }
    services[svc.name] = out
  }
  const obj = { services }
  if (state.version) obj.version = state.version
  const nets = (state.networks || []).filter(Boolean); if (nets.length) obj.networks = Object.fromEntries(nets.map(n => [n, {}]))
  return obj
}

function dumpYAML(value, indent = 0) {
  const sp = '  '.repeat(indent)
  const nl = '\n'
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return quoteStr(value)
  if (typeof value === 'number' || typeof value === 'bigint') return String(value)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return value.map(v => `${sp}- ${dumpYAML(v, indent + 1).replace(/^\s+/, '')}`).join(nl)
  }
  const keys = Object.keys(value)
  if (!keys.length) return '{}'
  return keys.map(k => {
    const v = value[k]
    const rendered = dumpYAML(v, indent + 1)
    const isMultiline = rendered.includes('\n')
    if (isMultiline) return `${sp}${k}:\n${'  '.repeat(indent + 1)}${rendered.replace(/\n/g, '\n' + '  '.repeat(indent + 1))}`
    return `${sp}${k}: ${rendered}`
  }).join(nl)
}

function quoteStr(s) {
  if (s === '') return "''"
  const needs = /[:#\-?&*!|>'\"%@`{}\[\],\n\r\t]|^\s|\s$/.test(s)
  if (!needs) return s
  return `'${s.replace(/'/g, "''")}'`
}

function downloadFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; document.body.appendChild(a); a.click()
  setTimeout(() => { URL.revokeObjectURL(url); a.remove() }, 0)
}

async function copyToClipboard(text) {
  try { await navigator.clipboard.writeText(text); toast('РЎРєРѕРїРёСЂРѕРІР°РЅРѕ РІ Р±СѓС„РµСЂ РѕР±РјРµРЅР°') }
  catch { toast('РќРµ СѓРґР°Р»РѕСЃСЊ СЃРєРѕРїРёСЂРѕРІР°С‚СЊ', true) }
}

function dockerfileFor(tpl) {
  switch (tpl) {
    case 'node':
      return `# Node.js\nFROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --only=production\nCOPY . .\nEXPOSE 3000\nCMD ["npm","start"]\n`
    case 'python':
      return `# Python\nFROM python:3.12-slim\nENV PYTHONDONTWRITEBYTECODE=1 \\\n+    PYTHONUNBUFFERED=1\nWORKDIR /app\nCOPY requirements.txt ./\nRUN pip install -r requirements.txt\nCOPY . .\nEXPOSE 8000\nCMD ["python","app.py"]\n`
    case 'go':
      return `# Go\nFROM golang:1.23-alpine AS build\nWORKDIR /src\nCOPY . .\nRUN go build -o app ./...\n\nFROM alpine:3.20\nWORKDIR /app\nCOPY --from=build /src/app ./app\nEXPOSE 8080\nCMD ["/app/app"]\n`
    case 'java':
      return `# Java JAR\nFROM eclipse-temurin:21-jre\nWORKDIR /app\nCOPY target/app.jar ./app.jar\nEXPOSE 8080\nENTRYPOINT ["java","-jar","/app/app.jar"]\n`
    case 'nginx':
      return `# Nginx static\nFROM nginx:alpine\nCOPY ./dist /usr/share/nginx/html\nEXPOSE 80\nCMD ["nginx","-g","daemon off;"]\n`
    default:
      return ''
  }
}

function toast(msg, error = false) {
  const div = document.createElement('div')
  div.textContent = msg
  div.style.position = 'fixed'; div.style.bottom = '16px'; div.style.right = '16px'
  div.style.background = error ? '#e06c75' : '#2a2e45'
  div.style.color = 'white'; div.style.padding = '8px 12px'; div.style.borderRadius = '8px'
  div.style.boxShadow = '0 6px 28px rgba(0,0,0,.35)'
  document.body.appendChild(div)
  setTimeout(() => div.remove(), 1800)
}

createRoot(document.getElementById('root')).render(<App />)

