/*
 * REDLINE save bridge, loaded first by every self-hosted game.
 *
 * Self-hosted games run in a sandboxed frame with an opaque origin, so the browser refuses them
 * localStorage. This gives each game a private stand-in: REDLINE hands over the game's saved data
 * through the frame's name when it opens, and the game posts changes back. The game never sees
 * REDLINE's own storage, cookies or page; REDLINE keeps the data under "redline.save.<game id>".
 */
;(function () {
  var PREFIX = 'redline-save:'
  var data = {}
  try {
    if (typeof window.name === 'string' && window.name.indexOf(PREFIX) === 0) {
      var parsed = JSON.parse(window.name.slice(PREFIX.length))
      if (parsed && typeof parsed === 'object') data = parsed
    }
  } catch (e) {}
  try {
    window.name = ''
  } catch (e) {}

  var timer = null
  function flush() {
    timer = null
    try {
      window.parent.postMessage({ source: 'redline-save', data: data }, '*')
    } catch (e) {}
  }
  function changed() {
    if (!timer) timer = setTimeout(flush, 500)
  }
  function has(k) {
    return Object.prototype.hasOwnProperty.call(data, k)
  }

  var api = {
    getItem: function (k) {
      k = String(k)
      return has(k) ? data[k] : null
    },
    setItem: function (k, v) {
      data[String(k)] = String(v)
      changed()
    },
    removeItem: function (k) {
      delete data[String(k)]
      changed()
    },
    clear: function () {
      data = {}
      changed()
    },
    key: function (i) {
      var keys = Object.keys(data)
      return i >= 0 && i < keys.length ? keys[i] : null
    },
  }

  // A Proxy so games that use localStorage.foo or localStorage['foo'] work too.
  var store = new Proxy(api, {
    get: function (t, k) {
      if (k === 'length') return Object.keys(data).length
      if (typeof k === 'string' && Object.prototype.hasOwnProperty.call(api, k)) return api[k]
      if (typeof k !== 'string') return undefined
      // Helpers games add themselves, e.g. Storage.prototype.getObject = function () { ... this.getItem() }
      if (!has(k) && typeof Storage !== 'undefined' && typeof Storage.prototype[k] === 'function') return Storage.prototype[k]
      return has(k) ? data[k] : undefined
    },
    set: function (t, k, v) {
      api.setItem(k, v)
      return true
    },
    deleteProperty: function (t, k) {
      api.removeItem(k)
      return true
    },
    has: function (t, k) {
      return typeof k === 'string' && (has(k) || Object.prototype.hasOwnProperty.call(api, k))
    },
    ownKeys: function () {
      return Object.keys(data)
    },
    getOwnPropertyDescriptor: function (t, k) {
      if (typeof k === 'string' && has(k)) return { value: data[k], enumerable: true, configurable: true, writable: true }
      return undefined
    },
  })

  var native = null
  try {
    native = window.localStorage
    native.setItem('__redline_test', '1')
    native.removeItem('__redline_test')
  } catch (e) {
    native = null
  }
  if (!native) {
    // A throwaway sessionStorage stand-in; nothing in it is kept.
    var session = {
      _d: {},
      getItem: function (k) {
        return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null
      },
      setItem: function (k, v) {
        this._d[String(k)] = String(v)
      },
      removeItem: function (k) {
        delete this._d[String(k)]
      },
      clear: function () {
        this._d = {}
      },
      key: function (i) {
        return Object.keys(this._d)[i] || null
      },
    }
    try {
      Object.defineProperty(window, 'localStorage', { value: store, configurable: true })
    } catch (e) {}
    try {
      Object.defineProperty(window, 'sessionStorage', { value: session, configurable: true })
    } catch (e) {}
    // Service workers are refused too; offer a stand-in that never registers so offline-ready games still start.
    try {
      navigator.serviceWorker // throws in the sandbox
    } catch (e) {
      try {
        Object.defineProperty(navigator, 'serviceWorker', {
          configurable: true,
          value: {
            register: function () {
              return new Promise(function () {})
            },
            getRegistrations: function () {
              return Promise.resolve([])
            },
            addEventListener: function () {},
            ready: new Promise(function () {}),
            controller: null,
          },
        })
      } catch (e2) {}
    }
    // Cookies are refused in the sandbox too; keep them in memory so games that test for them don't crash.
    try {
      var jar = ''
      Object.defineProperty(document, 'cookie', {
        configurable: true,
        get: function () {
          return jar
        },
        set: function (v) {
          var pair = String(v).split(';')[0]
          var name = pair.split('=')[0]
          var parts = jar ? jar.split('; ').filter(function (c) { return c.split('=')[0] !== name }) : []
          parts.push(pair)
          jar = parts.join('; ')
        },
      })
    } catch (e) {}
  }

  window.addEventListener('pagehide', function () {
    if (timer) {
      clearTimeout(timer)
      flush()
    }
  })
})()
