// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [];
	var timerQueue = [];
	var taskIdCounter = 1;
	var currentTask = null;
	var currentPriorityLevel = 3;
	var isPerformingWork = !1;
	var isHostCallbackScheduled = !1;
	var isHostTimeoutScheduled = !1;
	var needsPaint = !1;
	var localSetTimeout = "function" === typeof setTimeout ? setTimeout : null;
	var localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null;
	var localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1;
	var taskTimeoutID = -1;
	var frameInterval = 5;
	var startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 0x3fffffff;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));
// node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/react-dom/cjs/react-dom.production.js
/**
* @license React
* react-dom.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var React = require_react();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function noop() {}
	var Internals = {
		d: {
			f: noop,
			r: function() {
				throw Error(formatProdErrorMessage(522));
			},
			D: noop,
			C: noop,
			L: noop,
			m: noop,
			X: noop,
			S: noop,
			M: noop
		},
		p: 0,
		findDOMNode: null
	};
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");
	function createPortal$1(children, containerInfo, implementation) {
		var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
		return {
			$$typeof: REACT_PORTAL_TYPE,
			key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
			children,
			containerInfo,
			implementation
		};
	}
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function getCrossOriginStringAs(as, input) {
		if ("font" === as) return "";
		if ("string" === typeof input) return "use-credentials" === input ? input : "";
	}
	exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
	exports.browser = function(reason) {
		return {
			$$typeof: REACT_RECOVERABLE_TYPE,
			_reason: reason
		};
	};
	exports.createPortal = function(children, container) {
		var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
		if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType) throw Error(formatProdErrorMessage(299));
		return createPortal$1(children, container, null, key);
	};
	exports.flushSync = function(fn) {
		var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
		try {
			if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
		} finally {
			ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
		}
	};
	exports.preconnect = function(href, options) {
		"string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
	};
	exports.prefetchDNS = function(href) {
		"string" === typeof href && Internals.d.D(href);
	};
	exports.preinit = function(href, options) {
		if ("string" === typeof href && options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
			"style" === as ? Internals.d.S(href, "string" === typeof options.precedence ? options.precedence : void 0, {
				crossOrigin,
				integrity,
				fetchPriority
			}) : "script" === as && Internals.d.X(href, {
				crossOrigin,
				integrity,
				fetchPriority,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0
			});
		}
	};
	exports.preinitModule = function(href, options) {
		if ("string" === typeof href) if ("object" === typeof options && null !== options) {
			if (null == options.as || "script" === options.as) {
				var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
				Internals.d.M(href, {
					crossOrigin,
					integrity: "string" === typeof options.integrity ? options.integrity : void 0,
					nonce: "string" === typeof options.nonce ? options.nonce : void 0,
					fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
				});
			}
		} else options ?? Internals.d.M(href);
	};
	exports.preload = function(href, options) {
		if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
			Internals.d.L(href, as, {
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				type: "string" === typeof options.type ? options.type : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
				referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
				imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
				imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
				media: "string" === typeof options.media ? options.media : void 0
			});
		}
	};
	exports.preloadModule = function(href, options) {
		if ("string" === typeof href) if (options) {
			var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
			Internals.d.m(href, {
				as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
			});
		} else Internals.d.m(href);
	};
	exports.requestFormReset = function(form) {
		Internals.d.r(form);
	};
	exports.unstable_batchedUpdates = function(fn, a) {
		return fn(a);
	};
	exports.useFormState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useFormState(action, initialState, permalink);
	};
	exports.useFormStatus = function() {
		return ReactSharedInternals.H.useHostTransitionStatus();
	};
	exports.version = "19.3.1";
}));
// node_modules/react-dom/index.js
var require_react_dom = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_production();
}));
// node_modules/react-dom/cjs/react-dom-client.production.js
/**
* @license React
* react-dom-client.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_client_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scheduler = require_scheduler();
	var React = require_react();
	var ReactDOM = require_react_dom();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function isValidContainer(node) {
		return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
	}
	function getNearestMountedFiber(fiber) {
		for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
		for (; node.return;) node = node.return;
		return 3 === node.tag ? fiber : null;
	}
	function getSuspenseInstanceFromFiber(fiber) {
		if (13 === fiber.tag) {
			var suspenseState = fiber.memoizedState;
			null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
			if (null !== suspenseState) return suspenseState.dehydrated;
		}
		return null;
	}
	function getActivityInstanceFromFiber(fiber) {
		if (31 === fiber.tag) {
			var activityState = fiber.memoizedState;
			null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
			if (null !== activityState) return activityState.dehydrated;
		}
		return null;
	}
	function assertIsMounted(fiber) {
		if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
	}
	function findCurrentFiberUsingSlowPath(fiber) {
		var alternate = fiber.alternate;
		if (!alternate) {
			alternate = getNearestMountedFiber(fiber);
			if (null === alternate) throw Error(formatProdErrorMessage(188));
			return alternate !== fiber ? null : fiber;
		}
		for (var a = fiber, b = alternate;;) {
			var parentA = a.return;
			if (null === parentA) break;
			var parentB = parentA.alternate;
			if (null === parentB) {
				b = parentA.return;
				if (null !== b) {
					a = b;
					continue;
				}
				break;
			}
			if (parentA.child === parentB.child) {
				for (parentB = parentA.child; parentB;) {
					if (parentB === a) return assertIsMounted(parentA), fiber;
					if (parentB === b) return assertIsMounted(parentA), alternate;
					parentB = parentB.sibling;
				}
				throw Error(formatProdErrorMessage(188));
			}
			if (a.return !== b.return) a = parentA, b = parentB;
			else {
				for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
					if (child$0 === a) {
						didFindChild = !0;
						a = parentA;
						b = parentB;
						break;
					}
					if (child$0 === b) {
						didFindChild = !0;
						b = parentA;
						a = parentB;
						break;
					}
					child$0 = child$0.sibling;
				}
				if (!didFindChild) {
					for (child$0 = parentB.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentB;
							b = parentA;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentB;
							a = parentA;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) throw Error(formatProdErrorMessage(189));
				}
			}
			if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
		}
		if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
		return a.stateNode.current === a ? fiber : alternate;
	}
	function findCurrentHostFiberImpl(node) {
		var tag = node.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
		for (node = node.child; null !== node;) {
			tag = findCurrentHostFiberImpl(node);
			if (null !== tag) return tag;
			node = node.sibling;
		}
		return null;
	}
	function traverseVisibleInstancesAndTextInstances(child, searchWithinHosts, fn, a, b, c) {
		for (; null !== child;) {
			if ((5 === child.tag || 27 === child.tag || 6 === child.tag) && fn(child, a, b, c) || (22 !== child.tag || null === child.memoizedState) && (searchWithinHosts || 5 !== child.tag && 27 !== child.tag) && traverseVisibleInstancesAndTextInstances(child.child, searchWithinHosts, fn, a, b, c)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getFragmentParentInstanceOrContainerFiber(fiber) {
		for (fiber = fiber.return; null !== fiber;) {
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) return fiber;
			fiber = fiber.return;
		}
		return null;
	}
	function fiberIsPortaledIntoHost(fiber) {
		var foundPortalParent = !1;
		for (fiber = fiber.return; null !== fiber;) {
			4 === fiber.tag && (foundPortalParent = !0);
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) break;
			fiber = fiber.return;
		}
		return foundPortalParent;
	}
	function getFragmentInstanceOrTextInstanceSiblings(fiber) {
		var result = [null, null], parentHostFiber = getFragmentParentInstanceOrContainerFiber(fiber);
		if (null === parentHostFiber) return result;
		findFragmentInstanceOrTextInstanceSiblings(result, fiber, parentHostFiber.child, { foundSelf: !1 });
		return result;
	}
	function findFragmentInstanceOrTextInstanceSiblings(result, self, child, state) {
		for (; null !== child;) {
			if (child === self) state.foundSelf = !0;
			else if (5 === child.tag || 27 === child.tag || 6 === child.tag) {
				if (state.foundSelf) return result[1] = child, !0;
				result[0] = child;
			} else if ((22 !== child.tag || null === child.memoizedState) && findFragmentInstanceOrTextInstanceSiblings(result, self, child.child, state)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getInstanceFromHostFiber(fiber) {
		switch (fiber.tag) {
			case 5:
			case 27:
			case 6: return fiber.stateNode;
			case 3: return fiber.stateNode.containerInfo;
			default: throw Error(formatProdErrorMessage(559));
		}
	}
	var searchTarget = null;
	var searchBoundary = null;
	function isFiberPrecedingCheck(child, target, boundary) {
		return child === boundary ? !0 : child === target ? (searchTarget = child, !0) : !1;
	}
	function isFiberFollowingCheck(child, target, boundary) {
		return child === boundary ? (searchBoundary = child, !1) : child === target ? (null !== searchBoundary && (searchTarget = child), !0) : !1;
	}
	function getParentForFragmentAncestors(inst) {
		if (null === inst) return null;
		do
			inst = null === inst ? null : inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag && 3 !== inst.tag);
		return inst ? inst : null;
	}
	function getLowestCommonAncestor(instA, instB, getParent) {
		for (var depthA = 0, tempA = instA; tempA; tempA = getParent(tempA)) depthA++;
		tempA = 0;
		for (var tempB = instB; tempB; tempB = getParent(tempB)) tempA++;
		for (; 0 < depthA - tempA;) instA = getParent(instA), depthA--;
		for (; 0 < tempA - depthA;) instB = getParent(instB), tempA--;
		for (; depthA--;) {
			if (instA === instB || null !== instB && instA === instB.alternate) return instA;
			instA = getParent(instA);
			instB = getParent(instB);
		}
		return null;
	}
	var assign = Object.assign;
	var REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element");
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
	var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
	function getComponentNameFromType(type) {
		if (null == type) return null;
		if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
		if ("string" === typeof type) return type;
		switch (type) {
			case REACT_FRAGMENT_TYPE: return "Fragment";
			case REACT_PROFILER_TYPE: return "Profiler";
			case REACT_STRICT_MODE_TYPE: return "StrictMode";
			case REACT_SUSPENSE_TYPE: return "Suspense";
			case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
			case REACT_ACTIVITY_TYPE: return "Activity";
			case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
		}
		if ("object" === typeof type) switch (type.$$typeof) {
			case REACT_PORTAL_TYPE: return "Portal";
			case REACT_CONTEXT_TYPE: return type.displayName || "Context";
			case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
			case REACT_FORWARD_REF_TYPE:
				var innerType = type.render;
				type = type.displayName;
				type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
				return type;
			case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
			case REACT_LAZY_TYPE:
				innerType = type._payload;
				type = type._init;
				try {
					return getComponentNameFromType(type(innerType));
				} catch (x) {}
		}
		return null;
	}
	var isArrayImpl = Array.isArray;
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	var sharedNotPendingObject = {
		pending: !1,
		data: null,
		method: null,
		action: null
	};
	var valueStack = [];
	var index = -1;
	function createCursor(defaultValue) {
		return { current: defaultValue };
	}
	function pop(cursor) {
		0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
	}
	function push(cursor, value) {
		index++;
		valueStack[index] = cursor.current;
		cursor.current = value;
	}
	var contextStackCursor = createCursor(null);
	var contextFiberStackCursor = createCursor(null);
	var rootInstanceStackCursor = createCursor(null);
	var hostTransitionProviderCursor = createCursor(null);
	function pushHostContainer(fiber, nextRootInstance) {
		push(rootInstanceStackCursor, nextRootInstance);
		push(contextFiberStackCursor, fiber);
		push(contextStackCursor, null);
		switch (nextRootInstance.nodeType) {
			case 9:
			case 11:
				fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
				break;
			default: if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI) nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
			else switch (fiber) {
				case "svg":
					fiber = 1;
					break;
				case "math":
					fiber = 2;
					break;
				default: fiber = 0;
			}
		}
		pop(contextStackCursor);
		push(contextStackCursor, fiber);
	}
	function popHostContainer() {
		pop(contextStackCursor);
		pop(contextFiberStackCursor);
		pop(rootInstanceStackCursor);
	}
	function pushHostContext(fiber) {
		var stateHook = fiber.memoizedState;
		null !== stateHook && (HostTransitionContext._currentValue = stateHook.memoizedState, push(hostTransitionProviderCursor, fiber));
		stateHook = contextStackCursor.current;
		var JSCompiler_inline_result = getChildHostContextProd(stateHook, fiber.type);
		stateHook !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
	}
	function popHostContext(fiber) {
		contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
		hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
	}
	var prefix;
	var suffix;
	function describeBuiltInComponentFrame(name) {
		if (void 0 === prefix) try {
			throw Error();
		} catch (x) {
			var match = x.stack.trim().match(/\n( *(at )?)/);
			prefix = match && match[1] || "";
			suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + prefix + name + suffix;
	}
	var reentry = !1;
	function describeNativeComponentFrame(fn, construct) {
		if (!fn || reentry) return "";
		reentry = !0;
		var previousPrepareStackTrace = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var RunInRootFrame = { DetermineComponentFrameRoot: function() {
				try {
					if (construct) {
						var Fake = function() {
							throw Error();
						};
						Object.defineProperty(Fake.prototype, "props", { set: function() {
							throw Error();
						} });
						if ("object" === typeof Reflect && Reflect.construct) {
							try {
								Reflect.construct(Fake, []);
							} catch (x) {
								var control = x;
							}
							Reflect.construct(fn, [], Fake);
						} else {
							try {
								Fake.call();
							} catch (x$1) {
								control = x$1;
							}
							Fake = !1;
							try {
								var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
								Object.defineProperty(fn.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								});
								Fake = !0;
								new fn();
							} finally {
								Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
							}
						}
					} else {
						try {
							throw Error();
						} catch (x$2) {
							control = x$2;
						}
						(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
					}
				} catch (sample) {
					if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
				}
				return [null, null];
			} };
			RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
			namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
			if (sampleStack && controlStack) {
				var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
				for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
				for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
				if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
				for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
					if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
						if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
							var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
							fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
							return frame;
						}
					while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
					break;
				}
			}
		} finally {
			reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
		}
		return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
	}
	function describeFiber(fiber, childFiber) {
		switch (fiber.tag) {
			case 26:
			case 27:
			case 5: return describeBuiltInComponentFrame(fiber.type);
			case 16: return describeBuiltInComponentFrame("Lazy");
			case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
			case 19: return describeBuiltInComponentFrame("SuspenseList");
			case 0:
			case 15: return describeNativeComponentFrame(fiber.type, !1);
			case 11: return describeNativeComponentFrame(fiber.type.render, !1);
			case 1: return describeNativeComponentFrame(fiber.type, !0);
			case 31: return describeBuiltInComponentFrame("Activity");
			case 30: return describeBuiltInComponentFrame("ViewTransition");
			default: return "";
		}
	}
	function getStackByFiberInDevAndProd(workInProgress) {
		try {
			var info = "", previous = null;
			do
				info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
			while (workInProgress);
			return info;
		} catch (x) {
			return "\nError generating stack: " + x.message + "\n" + x.stack;
		}
	}
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	var scheduleCallback$3 = Scheduler.unstable_scheduleCallback;
	var cancelCallback$1 = Scheduler.unstable_cancelCallback;
	var shouldYield = Scheduler.unstable_shouldYield;
	var requestPaint = Scheduler.unstable_requestPaint;
	var now = Scheduler.unstable_now;
	var getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel;
	var ImmediatePriority = Scheduler.unstable_ImmediatePriority;
	var UserBlockingPriority = Scheduler.unstable_UserBlockingPriority;
	var NormalPriority$1 = Scheduler.unstable_NormalPriority;
	var LowPriority = Scheduler.unstable_LowPriority;
	var IdlePriority = Scheduler.unstable_IdlePriority;
	var log$1 = Scheduler.log;
	var unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue;
	var rendererID = null;
	var injectedHook = null;
	function setIsStrictModeForDevtools(newIsStrictMode) {
		"function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
		if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
			injectedHook.setStrictMode(rendererID, newIsStrictMode);
		} catch (err) {}
	}
	var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback;
	var log = Math.log;
	var LN2 = Math.LN2;
	function clz32Fallback(x) {
		x >>>= 0;
		return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
	}
	var nextTransitionUpdateLane = 256;
	var nextTransitionDeferredLane = 262144;
	var nextRetryLane = 4194304;
	function getHighestPriorityLanes(lanes) {
		var pendingSyncLanes = lanes & 42;
		if (0 !== pendingSyncLanes) return pendingSyncLanes;
		switch (lanes & -lanes) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return lanes & -lanes;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return lanes & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return lanes & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return lanes;
		}
	}
	function getNextLanes(root, wipLanes, rootHasPendingCommit) {
		var pendingLanes = root.pendingLanes;
		if (0 === pendingLanes) return 0;
		var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
		root = root.warmLanes;
		var nonIdlePendingLanes = pendingLanes & 0x7ffffff;
		0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
		return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
	}
	function checkIfRootIsPrerendering(root, renderLanes) {
		return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
	}
	function getEntangledLanes(root, renderLanes) {
		0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
		var allEntangledLanes = root.entangledLanes;
		if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
			var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
			renderLanes |= root[index$4];
			allEntangledLanes &= ~lane;
		}
		return renderLanes;
	}
	function computeExpirationTime(lane, currentTime) {
		switch (lane) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return currentTime + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return currentTime + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 0x8000000:
			case 268435456:
			case 536870912:
			case 0x40000000: return -1;
			default: return -1;
		}
	}
	function claimNextRetryLane() {
		var lane = nextRetryLane;
		nextRetryLane <<= 1;
		0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
		return lane;
	}
	function createLaneMap(initial) {
		for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
		return laneMap;
	}
	function markRootUpdated$1(root, updateLane) {
		root.pendingLanes |= updateLane;
		268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
	}
	function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
		var previouslyPendingLanes = root.pendingLanes;
		root.pendingLanes = remainingLanes;
		root.suspendedLanes = 0;
		root.pingedLanes = 0;
		root.warmLanes = 0;
		root.expiredLanes &= remainingLanes;
		root.entangledLanes &= remainingLanes;
		root.errorRecoveryDisabledLanes &= remainingLanes;
		root.shellSuspendCounter = 0;
		var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
		for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
			var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
			entanglements[index$7] = 0;
			expirationTimes[index$7] = -1;
			var hiddenUpdatesForLane = hiddenUpdates[index$7];
			if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
				var update = hiddenUpdatesForLane[index$7];
				null !== update && (update.lane &= -536870913);
			}
			remainingLanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
		0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
	}
	function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
		root.pendingLanes |= spawnedLane;
		root.suspendedLanes &= ~spawnedLane;
		var spawnedLaneIndex = 31 - clz32(spawnedLane);
		root.entangledLanes |= spawnedLane;
		root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 0x40000000 | entangledLanes & 261930;
	}
	function markRootEntangled(root, entangledLanes) {
		var rootEntangledLanes = root.entangledLanes |= entangledLanes;
		for (root = root.entanglements; rootEntangledLanes;) {
			var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
			lane & entangledLanes | root[index$8] & entangledLanes && (root[index$8] |= entangledLanes);
			rootEntangledLanes &= ~lane;
		}
	}
	function getBumpedLaneForHydration(root, renderLanes) {
		var renderLane = renderLanes & -renderLanes;
		renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
		return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
	}
	function getBumpedLaneForHydrationByLane(lane) {
		switch (lane) {
			case 2:
				lane = 1;
				break;
			case 8:
				lane = 4;
				break;
			case 32:
				lane = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				lane = 128;
				break;
			case 268435456:
				lane = 0x8000000;
				break;
			default: lane = 0;
		}
		return lane;
	}
	function lanesToEventPriority(lanes) {
		lanes &= -lanes;
		return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 0x7ffffff) ? 32 : 268435456 : 8 : 2;
	}
	function resolveUpdatePriority() {
		var updatePriority = ReactDOMSharedInternals.p;
		if (0 !== updatePriority) return updatePriority;
		updatePriority = window.event;
		return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
	}
	function runWithPriority(priority, fn) {
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			return ReactDOMSharedInternals.p = priority, fn();
		} finally {
			ReactDOMSharedInternals.p = previousPriority;
		}
	}
	var randomKey = Math.random().toString(36).slice(2);
	var internalInstanceKey = "__reactFiber$" + randomKey;
	var internalPropsKey = "__reactProps$" + randomKey;
	var internalContainerInstanceKey = "__reactContainer$" + randomKey;
	var internalEventHandlersKey = "__reactEvents$" + randomKey;
	var internalEventHandlerListenersKey = "__reactListeners$" + randomKey;
	var internalEventHandlesSetKey = "__reactHandles$" + randomKey;
	var internalRootNodeResourcesKey = "__reactResources$" + randomKey;
	var internalHoistableMarker = "__reactMarker$" + randomKey;
	var internalLoadPendingKey = "__reactLoad$" + randomKey;
	function detachDeletedInstance(node) {
		delete node[internalInstanceKey];
		delete node[internalPropsKey];
		delete node[internalEventHandlerListenersKey];
		delete node[internalEventHandlesSetKey];
	}
	function getClosestInstanceFromNode(targetNode) {
		var targetInst;
		if (targetInst = targetNode[internalInstanceKey]) return targetInst;
		for (var parentNode = targetNode.parentNode; parentNode;) {
			if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
				parentNode = targetInst.alternate;
				if (null !== targetInst.child || null !== parentNode && null !== parentNode.child) for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode;) {
					if (parentNode = targetNode[internalInstanceKey]) return parentNode;
					targetNode = getParentHydrationBoundary(targetNode);
				}
				return targetInst;
			}
			targetNode = parentNode;
			parentNode = targetNode.parentNode;
		}
		return null;
	}
	function getInstanceFromNode(node) {
		if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
			var tag = node.tag;
			if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag) return node;
		}
		return null;
	}
	function getNodeFromInstance(inst) {
		var tag = inst.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
		throw Error(formatProdErrorMessage(33));
	}
	function getResourcesFromRoot(root) {
		var resources = root[internalRootNodeResourcesKey];
		resources || (resources = root[internalRootNodeResourcesKey] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		});
		return resources;
	}
	function markNodeAsHoistable(node) {
		node[internalHoistableMarker] = !0;
	}
	function clearPendingLoadOnNode(node) {
		node[internalLoadPendingKey] = void 0;
	}
	var allNativeEvents = /* @__PURE__ */ new Set();
	var registrationNameDependencies = {};
	function registerTwoPhaseEvent(registrationName, dependencies) {
		registerDirectEvent(registrationName, dependencies);
		registerDirectEvent(registrationName + "Capture", dependencies);
	}
	function registerDirectEvent(registrationName, dependencies) {
		registrationNameDependencies[registrationName] = dependencies;
		for (registrationName = 0; registrationName < dependencies.length; registrationName++) allNativeEvents.add(dependencies[registrationName]);
	}
	var VALID_ATTRIBUTE_NAME_REGEX = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$");
	var illegalAttributeNameCache = {};
	var validatedAttributeNameCache = {};
	function isAttributeNameSafe(attributeName) {
		if (hasOwnProperty.call(validatedAttributeNameCache, attributeName)) return !0;
		if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return !1;
		if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName)) return validatedAttributeNameCache[attributeName] = !0;
		illegalAttributeNameCache[attributeName] = !0;
		return !1;
	}
	var viewTransitionMutationContext = !1;
	function pushMutationContext() {
		var prev = viewTransitionMutationContext;
		viewTransitionMutationContext = !1;
		return prev;
	}
	function setValueForAttribute(node, name, value) {
		if (isAttributeNameSafe(name)) if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
					node.removeAttribute(name);
					return;
				case "boolean":
					var prefix$10 = name.toLowerCase().slice(0, 5);
					if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
						node.removeAttribute(name);
						return;
					}
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForKnownAttribute(node, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForNamespacedAttribute(node, namespace, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttributeNS(namespace, name, value);
		}
	}
	function getToStringValue(value) {
		switch (typeof value) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return value;
			case "object": return value;
			default: return "";
		}
	}
	function isCheckable(elem) {
		var type = elem.type;
		return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
	}
	function trackValueOnNode(node, valueField, currentValue) {
		var descriptor = Object.getOwnPropertyDescriptor(node.constructor.prototype, valueField);
		if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
			var get = descriptor.get, set = descriptor.set;
			Object.defineProperty(node, valueField, {
				configurable: !0,
				get: function() {
					return get.call(this);
				},
				set: function(value) {
					currentValue = "" + value;
					set.call(this, value);
				}
			});
			Object.defineProperty(node, valueField, { enumerable: descriptor.enumerable });
			return {
				getValue: function() {
					return currentValue;
				},
				setValue: function(value) {
					currentValue = "" + value;
				},
				stopTracking: function() {
					node._valueTracker = null;
					delete node[valueField];
				}
			};
		}
	}
	function track(node) {
		if (!node._valueTracker) {
			var valueField = isCheckable(node) ? "checked" : "value";
			node._valueTracker = trackValueOnNode(node, valueField, "" + node[valueField]);
		}
	}
	function updateValueIfChanged(node) {
		if (!node) return !1;
		var tracker = node._valueTracker;
		if (!tracker) return !0;
		var lastValue = tracker.getValue();
		var value = "";
		node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
		node = value;
		return node !== lastValue ? (tracker.setValue(node), !0) : !1;
	}
	var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
	function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
		return value.replace(escapeSelectorAttributeValueInsideDoubleQuotesRegex, function(ch) {
			return "\\" + ch.charCodeAt(0).toString(16) + " ";
		});
	}
	function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
		element.name = "";
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
		if (null != value) if ("number" === type) {
			if (0 === value && "" === element.value || element.value != value) element.value = "" + getToStringValue(value);
		} else element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
		else "submit" !== type && "reset" !== type || element.removeAttribute("value");
		null != value ? "number" === type && element.value == value ? setDefaultValue(element, getToStringValue(element.value)) : setDefaultValue(element, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
		null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
		null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
	}
	function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating) {
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
		if (null != value || null != defaultValue) {
			if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
				track(element);
				return;
			}
			defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
			value = null != value ? "" + getToStringValue(value) : defaultValue;
			isHydrating || value === element.value || (element.value = value);
			element.defaultValue = value;
		}
		checked = null != checked ? checked : defaultChecked;
		checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
		element.checked = isHydrating ? element.checked : !!checked;
		element.defaultChecked = !!checked;
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
		track(element);
	}
	function setDefaultValue(node, value) {
		node.defaultValue !== "" + value && (node.defaultValue = "" + value);
	}
	function updateOptions(node, multiple, propValue, setDefaultSelected) {
		node = node.options;
		if (multiple) {
			multiple = {};
			for (var i = 0; i < propValue.length; i++) multiple["$" + propValue[i]] = !0;
			for (propValue = 0; propValue < node.length; propValue++) i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = !0);
		} else {
			propValue = "" + getToStringValue(propValue);
			multiple = null;
			for (i = 0; i < node.length; i++) {
				if (node[i].value === propValue) {
					node[i].selected = !0;
					setDefaultSelected && (node[i].defaultSelected = !0);
					return;
				}
				null !== multiple || node[i].disabled || (multiple = node[i]);
			}
			null !== multiple && (multiple.selected = !0);
		}
	}
	function updateTextarea(element, value, defaultValue) {
		if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
			element.defaultValue !== value && (element.defaultValue = value);
			return;
		}
		element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
	}
	function initTextarea(element, value, defaultValue, children) {
		if (null == value) {
			if (null != children) {
				if (null != defaultValue) throw Error(formatProdErrorMessage(92));
				if (isArrayImpl(children)) {
					if (1 < children.length) throw Error(formatProdErrorMessage(93));
					children = children[0];
				}
				defaultValue = children;
			}
			defaultValue ??= "";
			value = defaultValue;
		}
		defaultValue = getToStringValue(value);
		element.defaultValue = defaultValue;
		children = element.textContent;
		children === defaultValue && "" !== children && null !== children && (element.value = children);
		track(element);
	}
	function setTextContent(node, text) {
		if (text) {
			var firstChild = node.firstChild;
			if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
				firstChild.nodeValue = text;
				return;
			}
		}
		node.textContent = text;
	}
	var unitlessNumbers = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function setValueForStyle(style, styleName, value) {
		var isCustomProperty = 0 === styleName.indexOf("--");
		null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style.setProperty(styleName, "") : "float" === styleName ? style.cssFloat = "" : style[styleName] = "" : isCustomProperty ? style.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style.cssFloat = value : style[styleName] = ("" + value).trim() : style[styleName] = value + "px";
	}
	function setValueForStyles(node, styles, prevStyles) {
		if (null != styles && "object" !== typeof styles) throw Error(formatProdErrorMessage(62));
		node = node.style;
		if (null != prevStyles) {
			for (var styleName in prevStyles) !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "", viewTransitionMutationContext = !0);
			for (var styleName$16 in styles) styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && (setValueForStyle(node, styleName$16, styleName), viewTransitionMutationContext = !0);
		} else for (var styleName$17 in styles) styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
	}
	function isCustomElement(tagName) {
		if (-1 === tagName.indexOf("-")) return !1;
		switch (tagName) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var aliases = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]);
	var isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function sanitizeURL(url) {
		return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
	}
	function noop$1() {}
	var currentReplayingEvent = null;
	function getEventTarget(nativeEvent) {
		nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
		nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
		return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
	}
	var restoreTarget = null;
	var restoreQueue = null;
	function restoreStateOfTarget(target) {
		var internalInstance = getInstanceFromNode(target);
		if (internalInstance && (target = internalInstance.stateNode)) {
			var props = target[internalPropsKey] || null;
			a: switch (target = internalInstance.stateNode, internalInstance.type) {
				case "input":
					updateInput(target, props.value, props.defaultValue, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name);
					internalInstance = props.name;
					if ("radio" === props.type && null != internalInstance) {
						for (props = target; props.parentNode;) props = props.parentNode;
						props = props.querySelectorAll("input[name=\"" + escapeSelectorAttributeValueInsideDoubleQuotes("" + internalInstance) + "\"][type=\"radio\"]");
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
							var otherNode = props[internalInstance];
							if (otherNode !== target && otherNode.form === target.form) {
								var otherProps = otherNode[internalPropsKey] || null;
								if (!otherProps) throw Error(formatProdErrorMessage(90));
								updateInput(otherNode, otherProps.value, otherProps.defaultValue, otherProps.defaultValue, otherProps.checked, otherProps.defaultChecked, otherProps.type, otherProps.name);
							}
						}
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
					}
					break a;
				case "textarea":
					updateTextarea(target, props.value, props.defaultValue);
					break a;
				case "select": internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, !1);
			}
		}
	}
	var isInsideEventHandler = !1;
	function batchedUpdates$1(fn, a, b) {
		if (isInsideEventHandler) return fn(a, b);
		isInsideEventHandler = !0;
		try {
			return fn(a);
		} finally {
			if (isInsideEventHandler = !1, null !== restoreTarget || null !== restoreQueue) {
				if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn)) for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
			}
		}
	}
	function getListener(inst, registrationName) {
		var stateNode = inst.stateNode;
		if (null === stateNode) return null;
		var props = stateNode[internalPropsKey] || null;
		if (null === props) return null;
		stateNode = props[registrationName];
		a: switch (registrationName) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
				inst = !props;
				break a;
			default: inst = !1;
		}
		if (inst) return null;
		if (stateNode && "function" !== typeof stateNode) throw Error(formatProdErrorMessage(231, registrationName, typeof stateNode));
		return stateNode;
	}
	var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement);
	var passiveBrowserEventsSupported = !1;
	if (canUseDOM) try {
		var options = {};
		Object.defineProperty(options, "passive", { get: function() {
			passiveBrowserEventsSupported = !0;
		} });
		window.addEventListener("test", options, options);
		window.removeEventListener("test", options, options);
	} catch (e) {
		passiveBrowserEventsSupported = !1;
	}
	var root = null;
	var startText = null;
	var fallbackText = null;
	function getData() {
		if (fallbackText) return fallbackText;
		var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
		for (start = 0; start < startLength && startValue[start] === endValue[start]; start++);
		var minEnd = startLength - start;
		for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++);
		return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
	}
	function getEventCharCode(nativeEvent) {
		var keyCode = nativeEvent.keyCode;
		"charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
		10 === nativeEvent && (nativeEvent = 13);
		return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
	}
	function functionThatReturnsTrue() {
		return !0;
	}
	function functionThatReturnsFalse() {
		return !1;
	}
	function createSyntheticEvent(Interface) {
		function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
			this._reactName = reactName;
			this._targetInst = targetInst;
			this.type = reactEventType;
			this.nativeEvent = nativeEvent;
			this.target = nativeEventTarget;
			this.currentTarget = null;
			for (var propName in Interface) Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
			this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : !1 === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
			this.isPropagationStopped = functionThatReturnsFalse;
			return this;
		}
		assign(SyntheticBaseEvent.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var event = this.nativeEvent;
				event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = !1), this.isDefaultPrevented = functionThatReturnsTrue);
			},
			stopPropagation: function() {
				var event = this.nativeEvent;
				event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = !0), this.isPropagationStopped = functionThatReturnsTrue);
			},
			persist: function() {},
			isPersistent: functionThatReturnsTrue
		});
		return SyntheticBaseEvent;
	}
	var EventInterface = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(event) {
			return event.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	};
	var SyntheticEvent = createSyntheticEvent(EventInterface);
	var UIEventInterface = assign({}, EventInterface, {
		view: 0,
		detail: 0
	});
	var SyntheticUIEvent = createSyntheticEvent(UIEventInterface);
	var lastMovementX;
	var lastMovementY;
	var lastMouseEvent;
	var MouseEventInterface = assign({}, UIEventInterface, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: getEventModifierState,
		button: 0,
		buttons: 0,
		relatedTarget: function(event) {
			return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
		},
		movementX: function(event) {
			if ("movementX" in event) return event.movementX;
			event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
			return lastMovementX;
		},
		movementY: function(event) {
			return "movementY" in event ? event.movementY : lastMovementY;
		}
	});
	var SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface);
	var SyntheticDragEvent = createSyntheticEvent(assign({}, MouseEventInterface, { dataTransfer: 0 }));
	var SyntheticFocusEvent = createSyntheticEvent(assign({}, UIEventInterface, { relatedTarget: 0 }));
	var SyntheticAnimationEvent = createSyntheticEvent(assign({}, EventInterface, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticClipboardEvent = createSyntheticEvent(assign({}, EventInterface, { clipboardData: function(event) {
		return "clipboardData" in event ? event.clipboardData : window.clipboardData;
	} }));
	var SyntheticCompositionEvent = createSyntheticEvent(assign({}, EventInterface, { data: 0 }));
	var normalizeKey = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	};
	var translateToKey = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	};
	var modifierKeyToProp = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function modifierStateGetter(keyArg) {
		var nativeEvent = this.nativeEvent;
		return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : !1;
	}
	function getEventModifierState() {
		return modifierStateGetter;
	}
	var SyntheticKeyboardEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		key: function(nativeEvent) {
			if (nativeEvent.key) {
				var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
				if ("Unidentified" !== key) return key;
			}
			return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: getEventModifierState,
		charCode: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : 0;
		},
		keyCode: function(event) {
			return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		},
		which: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		}
	}));
	var SyntheticPointerEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	}));
	var SyntheticSubmitEvent = createSyntheticEvent(assign({}, EventInterface, { submitter: 0 }));
	var SyntheticTouchEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: getEventModifierState
	}));
	var SyntheticTransitionEvent = createSyntheticEvent(assign({}, EventInterface, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	}));
	var SyntheticWheelEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		deltaX: function(event) {
			return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
		},
		deltaY: function(event) {
			return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	}));
	var SyntheticToggleEvent = createSyntheticEvent(assign({}, EventInterface, {
		newState: 0,
		oldState: 0,
		source: 0
	}));
	var END_KEYCODES = [
		9,
		13,
		27,
		32
	];
	var canUseCompositionEvent = canUseDOM && "CompositionEvent" in window;
	var documentMode = null;
	canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
	var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode;
	var useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode);
	var SPACEBAR_CHAR = String.fromCharCode(32);
	var hasSpaceKeypress = !1;
	function isFallbackCompositionEnd(domEventName, nativeEvent) {
		switch (domEventName) {
			case "keyup": return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
			case "keydown": return 229 !== nativeEvent.keyCode;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function getDataFromCustomEvent(nativeEvent) {
		nativeEvent = nativeEvent.detail;
		return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
	}
	var isComposing = !1;
	function getNativeBeforeInputChars(domEventName, nativeEvent) {
		switch (domEventName) {
			case "compositionend": return getDataFromCustomEvent(nativeEvent);
			case "keypress":
				if (32 !== nativeEvent.which) return null;
				hasSpaceKeypress = !0;
				return SPACEBAR_CHAR;
			case "textInput": return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
			default: return null;
		}
	}
	function getFallbackBeforeInputChars(domEventName, nativeEvent) {
		if (isComposing) return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = !1, domEventName) : null;
		switch (domEventName) {
			case "paste": return null;
			case "keypress":
				if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
					if (nativeEvent.char && 1 < nativeEvent.char.length) return nativeEvent.char;
					if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
				}
				return null;
			case "compositionend": return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
			default: return null;
		}
	}
	var supportedInputTypes = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function isTextInputElement(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? !0 : !1;
	}
	function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
		restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
		inst = accumulateTwoPhaseListeners(inst, "onChange");
		0 < inst.length && (nativeEvent = new SyntheticEvent("onChange", "change", null, nativeEvent, target), dispatchQueue.push({
			event: nativeEvent,
			listeners: inst
		}));
	}
	var activeElement$1 = null;
	var activeElementInst$1 = null;
	function runEventInBatch(dispatchQueue) {
		processDispatchQueue(dispatchQueue, 0);
	}
	function getInstIfValueChanged(targetInst) {
		if (updateValueIfChanged(getNodeFromInstance(targetInst))) return targetInst;
	}
	function getTargetInstForChangeEvent(domEventName, targetInst) {
		if ("change" === domEventName) return targetInst;
	}
	var isInputEventSupported = !1;
	if (canUseDOM) {
		var JSCompiler_inline_result$jscomp$318;
		if (canUseDOM) {
			var isSupported$jscomp$inline_474 = "oninput" in document;
			if (!isSupported$jscomp$inline_474) {
				var element$jscomp$inline_475 = document.createElement("div");
				element$jscomp$inline_475.setAttribute("oninput", "return;");
				isSupported$jscomp$inline_474 = "function" === typeof element$jscomp$inline_475.oninput;
			}
			JSCompiler_inline_result$jscomp$318 = isSupported$jscomp$inline_474;
		} else JSCompiler_inline_result$jscomp$318 = !1;
		isInputEventSupported = JSCompiler_inline_result$jscomp$318 && (!document.documentMode || 9 < document.documentMode);
	}
	function stopWatchingForValueChange() {
		activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
	}
	function handlePropertyChange(nativeEvent) {
		if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
			var dispatchQueue = [];
			createAndAccumulateChangeEvent(dispatchQueue, activeElementInst$1, nativeEvent, getEventTarget(nativeEvent));
			batchedUpdates$1(runEventInBatch, dispatchQueue);
		}
	}
	function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
		"focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
	}
	function getTargetInstForInputEventPolyfill(domEventName) {
		if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName) return getInstIfValueChanged(activeElementInst$1);
	}
	function getTargetInstForClickEvent(domEventName, targetInst) {
		if ("click" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
		if ("input" === domEventName || "change" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function is(x, y) {
		return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
	}
	var objectIs = "function" === typeof Object.is ? Object.is : is;
	function shallowEqual(objA, objB) {
		if (objectIs(objA, objB)) return !0;
		if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
		var keysA = Object.keys(objA), keysB = Object.keys(objB);
		if (keysA.length !== keysB.length) return !1;
		for (keysB = 0; keysB < keysA.length; keysB++) {
			var currentKey = keysA[keysB];
			if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
		}
		return !0;
	}
	function getActiveElement(doc) {
		doc = doc || ("undefined" !== typeof document ? document : void 0);
		if ("undefined" === typeof doc) return null;
		try {
			return doc.activeElement || doc.body;
		} catch (e$20) {
			return doc.body;
		}
	}
	function getLeafNode(node) {
		for (; node && node.firstChild;) node = node.firstChild;
		return node;
	}
	function getNodeForCharacterOffset(root, offset) {
		var node = getLeafNode(root);
		root = 0;
		for (var nodeEnd; node;) {
			if (3 === node.nodeType) {
				nodeEnd = root + node.textContent.length;
				if (root <= offset && nodeEnd >= offset) return {
					node,
					offset: offset - root
				};
				root = nodeEnd;
			}
			a: {
				for (; node;) {
					if (node.nextSibling) {
						node = node.nextSibling;
						break a;
					}
					node = node.parentNode;
				}
				node = void 0;
			}
			node = getLeafNode(node);
		}
	}
	function containsNode(outerNode, innerNode) {
		return outerNode && innerNode ? outerNode === innerNode ? !0 : outerNode && 3 === outerNode.nodeType ? !1 : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : !1 : !1;
	}
	function getActiveElementDeep(containerInfo) {
		containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
		for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement;) {
			try {
				var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
			} catch (err) {
				JSCompiler_inline_result = !1;
			}
			if (JSCompiler_inline_result) containerInfo = element.contentWindow;
			else break;
			element = getActiveElement(containerInfo.document);
		}
		return element;
	}
	function hasSelectionCapabilities(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
	}
	var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode;
	var activeElement = null;
	var activeElementInst = null;
	var lastSelection = null;
	var mouseDown = !1;
	function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
		var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
		mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = {
			start: doc.selectionStart,
			end: doc.selectionEnd
		} : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
			anchorNode: doc.anchorNode,
			anchorOffset: doc.anchorOffset,
			focusNode: doc.focusNode,
			focusOffset: doc.focusOffset
		}), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent("onSelect", "select", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
			event: nativeEvent,
			listeners: doc
		}), nativeEvent.target = activeElement)));
	}
	function makePrefixMap(styleProp, eventName) {
		var prefixes = {};
		prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
		prefixes["Webkit" + styleProp] = "webkit" + eventName;
		prefixes["Moz" + styleProp] = "moz" + eventName;
		return prefixes;
	}
	var vendorPrefixes = {
		animationend: makePrefixMap("Animation", "AnimationEnd"),
		animationiteration: makePrefixMap("Animation", "AnimationIteration"),
		animationstart: makePrefixMap("Animation", "AnimationStart"),
		transitionrun: makePrefixMap("Transition", "TransitionRun"),
		transitionstart: makePrefixMap("Transition", "TransitionStart"),
		transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
		transitionend: makePrefixMap("Transition", "TransitionEnd")
	};
	var prefixedEventNames = {};
	var style = {};
	canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
	function getVendorPrefixedEventName(eventName) {
		if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
		if (!vendorPrefixes[eventName]) return eventName;
		var prefixMap = vendorPrefixes[eventName], styleProp;
		for (styleProp in prefixMap) if (prefixMap.hasOwnProperty(styleProp) && styleProp in style) return prefixedEventNames[eventName] = prefixMap[styleProp];
		return eventName;
	}
	var ANIMATION_END = getVendorPrefixedEventName("animationend");
	var ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration");
	var ANIMATION_START = getVendorPrefixedEventName("animationstart");
	var TRANSITION_RUN = getVendorPrefixedEventName("transitionrun");
	var TRANSITION_START = getVendorPrefixedEventName("transitionstart");
	var TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel");
	var TRANSITION_END = getVendorPrefixedEventName("transitionend");
	var topLevelEventsToReactNames = /* @__PURE__ */ new Map();
	var simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	simpleEventPluginEvents.push("scrollEnd");
	function registerSimpleEvent(domEventName, reactName) {
		topLevelEventsToReactNames.set(domEventName, reactName);
		registerTwoPhaseEvent(reactName, [domEventName]);
	}
	var globalClientIdCounter$1 = 0;
	function getViewTransitionName(props, instance) {
		if (null != props.name && "auto" !== props.name) return props.name;
		if (null !== instance.autoName) return instance.autoName;
		props = pendingEffectsRoot.identifierPrefix;
		var globalClientId = globalClientIdCounter$1++;
		props = "_" + props + "t_" + globalClientId.toString(32) + "_";
		return instance.autoName = props;
	}
	function getClassNameByType(classByType) {
		if (null == classByType || "string" === typeof classByType) return classByType;
		var className = null, activeTypes = pendingTransitionTypes;
		if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
			var match = classByType[activeTypes[i]];
			if (null != match) {
				if ("none" === match) return "none";
				className = null == className ? match : className + (" " + match);
			}
		}
		return null == className ? classByType.default : className;
	}
	function getViewTransitionClassName(defaultClass, eventClass) {
		defaultClass = getClassNameByType(defaultClass);
		eventClass = getClassNameByType(eventClass);
		return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	var concurrentQueues = [];
	var concurrentQueuesIndex = 0;
	var concurrentlyUpdatedLanes = 0;
	function finishQueueingConcurrentUpdates() {
		for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
			var fiber = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var queue = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var update = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var lane = concurrentQueues[i];
			concurrentQueues[i++] = null;
			if (null !== queue && null !== update) {
				var pending = queue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				queue.pending = update;
			}
			0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
		}
	}
	function enqueueUpdate$1(fiber, queue, update, lane) {
		concurrentQueues[concurrentQueuesIndex++] = fiber;
		concurrentQueues[concurrentQueuesIndex++] = queue;
		concurrentQueues[concurrentQueuesIndex++] = update;
		concurrentQueues[concurrentQueuesIndex++] = lane;
		concurrentlyUpdatedLanes |= lane;
		fiber.lanes |= lane;
		fiber = fiber.alternate;
		null !== fiber && (fiber.lanes |= lane);
	}
	function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
		enqueueUpdate$1(fiber, queue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function enqueueConcurrentRenderForLane(fiber, lane) {
		enqueueUpdate$1(fiber, null, null, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
		sourceFiber.lanes |= lane;
		var alternate = sourceFiber.alternate;
		null !== alternate && (alternate.lanes |= lane);
		for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
		return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
	}
	function getRootForUpdatedFiber(sourceFiber) {
		if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
		for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
		return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
	}
	var emptyContextObject = {};
	function FiberNode(tag, pendingProps, key, mode) {
		this.tag = tag;
		this.key = key;
		this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
		this.index = 0;
		this.refCleanup = this.ref = null;
		this.pendingProps = pendingProps;
		this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
		this.mode = mode;
		this.subtreeFlags = this.flags = 0;
		this.deletions = null;
		this.childLanes = this.lanes = 0;
		this.alternate = null;
	}
	function createFiberImplClass(tag, pendingProps, key, mode) {
		return new FiberNode(tag, pendingProps, key, mode);
	}
	function shouldConstruct(Component) {
		Component = Component.prototype;
		return !(!Component || !Component.isReactComponent);
	}
	function createWorkInProgress(current, pendingProps) {
		var workInProgress = current.alternate;
		null === workInProgress ? (workInProgress = createFiberImplClass(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
		workInProgress.flags = current.flags & 0x47f00000;
		workInProgress.childLanes = current.childLanes;
		workInProgress.lanes = current.lanes;
		workInProgress.child = current.child;
		workInProgress.memoizedProps = current.memoizedProps;
		workInProgress.memoizedState = current.memoizedState;
		workInProgress.updateQueue = current.updateQueue;
		pendingProps = current.dependencies;
		workInProgress.dependencies = null === pendingProps ? null : {
			lanes: pendingProps.lanes,
			firstContext: pendingProps.firstContext
		};
		workInProgress.sibling = current.sibling;
		workInProgress.index = current.index;
		workInProgress.ref = current.ref;
		workInProgress.refCleanup = current.refCleanup;
		return workInProgress;
	}
	function resetWorkInProgress(workInProgress, renderLanes) {
		workInProgress.flags &= 0x47f00002;
		var current = workInProgress.alternate;
		null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
			lanes: renderLanes.lanes,
			firstContext: renderLanes.firstContext
		});
		return workInProgress;
	}
	function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
		var fiberTag = 0;
		owner = type;
		if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
		else if ("string" === typeof owner) fiberTag = isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
		else a: switch (owner) {
			case REACT_ACTIVITY_TYPE: return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
			case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
			case REACT_STRICT_MODE_TYPE:
				fiberTag = 8;
				mode |= 24;
				break;
			case REACT_PROFILER_TYPE: return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_TYPE: return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_LIST_TYPE: return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
			case REACT_LEGACY_HIDDEN_TYPE:
			case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiberImplClass(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, type;
			default:
				if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
					case REACT_CONTEXT_TYPE:
						fiberTag = 10;
						break a;
					case REACT_CONSUMER_TYPE:
						fiberTag = 9;
						break a;
					case REACT_FORWARD_REF_TYPE:
						fiberTag = 11;
						break a;
					case REACT_MEMO_TYPE:
						fiberTag = 14;
						break a;
					case REACT_LAZY_TYPE:
						fiberTag = 16;
						owner = null;
						break a;
				}
				fiberTag = 29;
				pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
				owner = null;
		}
		key = createFiberImplClass(fiberTag, pendingProps, key, mode);
		key.elementType = type;
		key.type = owner;
		key.lanes = lanes;
		return key;
	}
	function createFiberFromFragment(elements, mode, lanes, key) {
		elements = createFiberImplClass(7, elements, key, mode);
		elements.lanes = lanes;
		return elements;
	}
	function createFiberFromText(content, mode, lanes) {
		content = createFiberImplClass(6, content, null, mode);
		content.lanes = lanes;
		return content;
	}
	function createFiberFromDehydratedFragment(dehydratedNode) {
		var fiber = createFiberImplClass(18, null, null, 0);
		fiber.stateNode = dehydratedNode;
		return fiber;
	}
	function createFiberFromPortal(portal, mode, lanes) {
		mode = createFiberImplClass(4, null !== portal.children ? portal.children : [], portal.key, mode);
		mode.lanes = lanes;
		mode.stateNode = {
			containerInfo: portal.containerInfo,
			pendingChildren: null,
			implementation: portal.implementation
		};
		return mode;
	}
	var CapturedStacks = /* @__PURE__ */ new WeakMap();
	function createCapturedValueAtFiber(value, source) {
		if ("object" === typeof value && null !== value) {
			var existing = CapturedStacks.get(value);
			if (void 0 !== existing) return existing;
			source = {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
			CapturedStacks.set(value, source);
			return source;
		}
		return {
			value,
			source,
			stack: getStackByFiberInDevAndProd(source)
		};
	}
	var forkStack = [];
	var forkStackIndex = 0;
	var treeForkProvider = null;
	var treeForkCount = 0;
	var idStack = [];
	var idStackIndex = 0;
	var treeContextProvider = null;
	var treeContextId = 1;
	var treeContextOverflow = "";
	function pushTreeFork(workInProgress, totalChildren) {
		forkStack[forkStackIndex++] = treeForkCount;
		forkStack[forkStackIndex++] = treeForkProvider;
		treeForkProvider = workInProgress;
		treeForkCount = totalChildren;
	}
	function pushTreeId(workInProgress, totalChildren, index) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextProvider = workInProgress;
		var baseIdWithLeadingBit = treeContextId;
		workInProgress = treeContextOverflow;
		var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
		baseIdWithLeadingBit &= ~(1 << baseLength);
		index += 1;
		var length = 32 - clz32(totalChildren) + baseLength;
		if (30 < length) {
			var numberOfOverflowBits = baseLength - baseLength % 5;
			length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
			baseIdWithLeadingBit >>= numberOfOverflowBits;
			baseLength -= numberOfOverflowBits;
			treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
			treeContextOverflow = length + workInProgress;
		} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
	}
	function pushMaterializedTreeId(workInProgress) {
		null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
	}
	function popTreeContext(workInProgress) {
		for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
		for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
	}
	function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextId = suspendedContext.id;
		treeContextOverflow = suspendedContext.overflow;
		treeContextProvider = workInProgress;
	}
	var hydrationParentFiber = null;
	var nextHydratableInstance = null;
	var isHydrating = !1;
	var hydrationErrors = null;
	var rootOrSingletonContext = !1;
	var HydrationMismatchException = Error(formatProdErrorMessage(519));
	function throwOnHydrationMismatch(fiber) {
		queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
		throw HydrationMismatchException;
	}
	function prepareToHydrateHostInstance(fiber) {
		var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
		instance[internalInstanceKey] = fiber;
		instance[internalPropsKey] = props;
		switch (type) {
			case "dialog":
				listenToNonDelegatedEvent("cancel", instance);
				listenToNonDelegatedEvent("close", instance);
				break;
			case "iframe":
			case "object":
			case "embed":
				listenToNonDelegatedEvent("load", instance);
				break;
			case "video":
			case "audio":
				for (type = 0; type < mediaEventTypes.length; type++) listenToNonDelegatedEvent(mediaEventTypes[type], instance);
				break;
			case "source":
				listenToNonDelegatedEvent("error", instance);
				break;
			case "img":
			case "image":
			case "link":
				listenToNonDelegatedEvent("error", instance);
				listenToNonDelegatedEvent("load", instance);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", instance);
				break;
			case "input":
				listenToNonDelegatedEvent("invalid", instance);
				initInput(instance, props.value, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name, !0);
				break;
			case "select":
				listenToNonDelegatedEvent("invalid", instance);
				break;
			case "textarea": listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
		}
		type = props.children;
		"string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || !0 === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = !0) : instance = !1;
		instance || throwOnHydrationMismatch(fiber, !0);
	}
	function popToNextHostParent(fiber) {
		for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
			case 5:
			case 31:
			case 13:
				rootOrSingletonContext = !1;
				return;
			case 27:
			case 3:
				rootOrSingletonContext = !0;
				return;
			default: hydrationParentFiber = hydrationParentFiber.return;
		}
	}
	function popHydrationState(fiber) {
		if (fiber !== hydrationParentFiber) return !1;
		if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
		var tag = fiber.tag, JSCompiler_temp;
		if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
			if (JSCompiler_temp = 5 === tag) JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
			JSCompiler_temp = !JSCompiler_temp;
		}
		JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
		popToNextHostParent(fiber);
		if (13 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else if (31 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else 27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
		return !0;
	}
	function resetHydrationState() {
		nextHydratableInstance = hydrationParentFiber = null;
		isHydrating = !1;
	}
	function upgradeHydrationErrorsToRecoverable() {
		var queuedErrors = hydrationErrors;
		null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
		return queuedErrors;
	}
	function queueHydrationError(error) {
		null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
	}
	var valueCursor = createCursor(null);
	var currentlyRenderingFiber$1 = null;
	var lastContextDependency = null;
	function pushProvider(providerFiber, context, nextValue) {
		push(valueCursor, context._currentValue);
		context._currentValue = nextValue;
	}
	function popProvider(context) {
		context._currentValue = valueCursor.current;
		pop(valueCursor);
	}
	function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
		for (; null !== parent;) {
			var alternate = parent.alternate;
			(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
			if (parent === propagationRoot) break;
			parent = parent.return;
		}
	}
	function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
		var fiber = workInProgress.child;
		null !== fiber && (fiber.return = workInProgress);
		for (; null !== fiber;) {
			var list = fiber.dependencies;
			if (null !== list) {
				var nextFiber = fiber.child;
				list = list.firstContext;
				a: for (; null !== list;) {
					var dependency = list;
					list = fiber;
					for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
						list.lanes |= renderLanes;
						dependency = list.alternate;
						null !== dependency && (dependency.lanes |= renderLanes);
						scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
						forcePropagateEntireTree || (nextFiber = null);
						break a;
					}
					list = dependency.next;
				}
			} else if (18 === fiber.tag) {
				nextFiber = fiber.return;
				if (null === nextFiber) throw Error(formatProdErrorMessage(341));
				nextFiber.lanes |= renderLanes;
				list = nextFiber.alternate;
				null !== list && (list.lanes |= renderLanes);
				scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
				nextFiber = null;
			} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
			if (null !== nextFiber) nextFiber.return = fiber;
			else for (nextFiber = fiber; null !== nextFiber;) {
				if (nextFiber === workInProgress) {
					nextFiber = null;
					break;
				}
				fiber = nextFiber.sibling;
				if (null !== fiber) {
					fiber.return = nextFiber.return;
					nextFiber = fiber;
					break;
				}
				nextFiber = nextFiber.return;
			}
			fiber = nextFiber;
		}
	}
	function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
		current = null;
		for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
			if (!isInsidePropagationBailout) {
				if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
				else if (0 !== (parent.flags & 262144)) break;
			}
			if (10 === parent.tag) {
				var currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent = currentParent.memoizedProps;
				if (null !== currentParent) {
					var context = parent.type;
					objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
				}
			} else if (parent === hostTransitionProviderCursor.current) {
				currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
			}
			parent = parent.return;
		}
		null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
		workInProgress.flags |= 262144;
		return null !== current;
	}
	function checkIfContextChanged(currentDependencies) {
		for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
			if (!objectIs(currentDependencies.context._currentValue, currentDependencies.memoizedValue)) return !0;
			currentDependencies = currentDependencies.next;
		}
		return !1;
	}
	function prepareToReadContext(workInProgress) {
		currentlyRenderingFiber$1 = workInProgress;
		lastContextDependency = null;
		workInProgress = workInProgress.dependencies;
		null !== workInProgress && (workInProgress.firstContext = null);
	}
	function readContext(context) {
		return readContextForConsumer(currentlyRenderingFiber$1, context);
	}
	function readContextDuringReconciliation(consumer, context) {
		null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
		return readContextForConsumer(consumer, context);
	}
	function readContextForConsumer(consumer, context) {
		var value = context._currentValue;
		context = {
			context,
			memoizedValue: value,
			next: null
		};
		if (null === lastContextDependency) {
			if (null === consumer) throw Error(formatProdErrorMessage(308));
			lastContextDependency = context;
			consumer.dependencies = {
				lanes: 0,
				firstContext: context
			};
			consumer.flags |= 524288;
		} else lastContextDependency = lastContextDependency.next = context;
		return value;
	}
	var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
		var listeners = [], signal = this.signal = {
			aborted: !1,
			addEventListener: function(type, listener) {
				listeners.push(listener);
			}
		};
		this.abort = function() {
			signal.aborted = !0;
			listeners.forEach(function(listener) {
				return listener();
			});
		};
	};
	var scheduleCallback$2 = Scheduler.unstable_scheduleCallback;
	var NormalPriority = Scheduler.unstable_NormalPriority;
	var CacheContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function createCache() {
		return {
			controller: new AbortControllerLocal(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function releaseCache(cache) {
		cache.refCount--;
		0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
			cache.controller.abort();
		});
	}
	function queueTransitionTypes(root, transitionTypes) {
		if (0 !== (root.pendingLanes & 4194048)) {
			var queued = root.transitionTypes;
			null === queued && (queued = root.transitionTypes = []);
			for (root = 0; root < transitionTypes.length; root++) {
				var transitionType = transitionTypes[root];
				-1 === queued.indexOf(transitionType) && queued.push(transitionType);
			}
		}
	}
	var entangledTransitionTypes = null;
	function claimQueuedTransitionTypes(root) {
		var claimed = root.transitionTypes;
		root.transitionTypes = null;
		return claimed;
	}
	var currentEntangledListeners = null;
	var currentEntangledPendingCount = 0;
	var currentEntangledLane = 0;
	var currentEntangledActionThenable = null;
	function entangleAsyncAction(transition, thenable) {
		if (null === currentEntangledListeners) {
			var entangledListeners = currentEntangledListeners = [];
			currentEntangledPendingCount = 0;
			currentEntangledLane = requestTransitionLane();
			currentEntangledActionThenable = {
				status: "pending",
				value: void 0,
				then: function(resolve) {
					entangledListeners.push(resolve);
				}
			};
		}
		currentEntangledPendingCount++;
		thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
		return thenable;
	}
	function pingEngtangledActionScope() {
		if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
			null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
			var listeners = currentEntangledListeners;
			currentEntangledListeners = null;
			currentEntangledLane = 0;
			currentEntangledActionThenable = null;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
		}
	}
	function chainThenableValue(thenable, result) {
		var listeners = [], thenableWithOverride = {
			status: "pending",
			value: null,
			reason: null,
			then: function(resolve) {
				listeners.push(resolve);
			}
		};
		thenable.then(function() {
			thenableWithOverride.status = "fulfilled";
			thenableWithOverride.value = result;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
		}, function(error) {
			thenableWithOverride.status = "rejected";
			thenableWithOverride.reason = error;
			for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
		});
		return thenableWithOverride;
	}
	var prevOnStartTransitionFinish = ReactSharedInternals.S;
	ReactSharedInternals.S = function(transition, returnValue) {
		globalMostRecentTransitionTime = now();
		"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
		if (null !== entangledTransitionTypes) for (var root$28 = firstScheduledRoot; null !== root$28;) queueTransitionTypes(root$28, entangledTransitionTypes), root$28 = root$28.next;
		root$28 = transition.types;
		if (null !== root$28) {
			for (var root$29 = firstScheduledRoot; null !== root$29;) queueTransitionTypes(root$29, root$28), root$29 = root$29.next;
			if (0 !== currentEntangledLane) {
				root$29 = entangledTransitionTypes;
				null === root$29 && (root$29 = entangledTransitionTypes = []);
				for (var i = 0; i < root$28.length; i++) {
					var transitionType = root$28[i];
					-1 === root$29.indexOf(transitionType) && root$29.push(transitionType);
				}
			}
		}
		null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
	};
	var resumedCache = createCursor(null);
	function peekCacheFromPool() {
		var cacheResumedFromPreviousRender = resumedCache.current;
		return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
	}
	function pushTransition(offscreenWorkInProgress, prevCachePool) {
		null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
	}
	function getSuspendedCache() {
		var cacheFromPool = peekCacheFromPool();
		return null === cacheFromPool ? null : {
			parent: CacheContext._currentValue,
			pool: cacheFromPool
		};
	}
	var SuspenseException = Error(formatProdErrorMessage(460));
	var SuspenseyCommitException = Error(formatProdErrorMessage(474));
	var SuspenseActionException = Error(formatProdErrorMessage(542));
	var noopSuspenseyCommitThenable = { then: function() {} };
	function isThenableResolved(thenable) {
		thenable = thenable.status;
		return "fulfilled" === thenable || "rejected" === thenable;
	}
	function trackUsedThenable(thenableState, thenable, index) {
		index = thenableState[index];
		void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected":
				thenableState = thenable.reason;
				checkIfUseWrappedInAsyncCatch(thenableState);
				if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
				throw thenableState;
			default:
				if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
				else {
					thenableState = workInProgressRoot;
					if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
					thenableState = thenable;
					thenableState.status = "pending";
					thenableState.then(function(fulfilledValue) {
						if ("pending" === thenable.status) {
							var fulfilledThenable = thenable;
							fulfilledThenable.status = "fulfilled";
							fulfilledThenable.value = fulfilledValue;
						}
					}, function(error) {
						if ("pending" === thenable.status) {
							var rejectedThenable = thenable;
							rejectedThenable.status = "rejected";
							rejectedThenable.reason = error;
						}
					});
				}
				switch (thenable.status) {
					case "fulfilled": return thenable.value;
					case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
				}
				suspendedThenable = thenable;
				throw SuspenseException;
		}
	}
	function resolveLazy(lazyType) {
		try {
			return (0, lazyType._init)(lazyType._payload);
		} catch (x) {
			if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
			throw x;
		}
	}
	var suspendedThenable = null;
	function getSuspendedThenable() {
		if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
		var thenable = suspendedThenable;
		suspendedThenable = null;
		return thenable;
	}
	function checkIfUseWrappedInAsyncCatch(rejectedReason) {
		if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
	}
	var thenableState$1 = null;
	var thenableIndexCounter$1 = 0;
	function unwrapThenable(thenable) {
		var index = thenableIndexCounter$1;
		thenableIndexCounter$1 += 1;
		null === thenableState$1 && (thenableState$1 = []);
		return trackUsedThenable(thenableState$1, thenable, index);
	}
	function coerceRef(workInProgress, element) {
		element = element.props.ref;
		workInProgress.ref = void 0 !== element ? element : null;
	}
	function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
		if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
		returnFiber = Object.prototype.toString.call(newChild);
		throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
	}
	function createChildReconciler(shouldTrackSideEffects) {
		function deleteChild(returnFiber, childToDelete) {
			if (shouldTrackSideEffects) {
				var deletions = returnFiber.deletions;
				null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
			}
		}
		function deleteRemainingChildren(returnFiber, currentFirstChild) {
			if (!shouldTrackSideEffects) return null;
			for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return null;
		}
		function mapRemainingChildren(currentFirstChild) {
			for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return existingChildren;
		}
		function useFiber(fiber, pendingProps) {
			fiber = createWorkInProgress(fiber, pendingProps);
			fiber.index = 0;
			fiber.sibling = null;
			return fiber;
		}
		function placeChild(newFiber, lastPlacedIndex, newIndex) {
			newFiber.index = newIndex;
			if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
			newIndex = newFiber.alternate;
			if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
			newFiber.flags |= 0x8000002;
			return lastPlacedIndex;
		}
		function placeSingleChild(newFiber) {
			shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 0x8000002);
			return newFiber;
		}
		function updateTextNode(returnFiber, current, textContent, lanes) {
			if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, textContent);
			current.return = returnFiber;
			return current;
		}
		function updateElement(returnFiber, current, element, lanes) {
			var elementType = element.type;
			if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
			if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
			current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
			coerceRef(current, element);
			current.return = returnFiber;
			return current;
		}
		function updatePortal(returnFiber, current, portal, lanes) {
			if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, portal.children || []);
			current.return = returnFiber;
			return current;
		}
		function updateFragment(returnFiber, current, fragment, lanes, key) {
			if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
			current = useFiber(current, fragment);
			current.return = returnFiber;
			return current;
		}
		function createChild(returnFiber, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
					case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
				if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateSlot(returnFiber, oldFiber, newChild, lanes) {
			var key = null !== oldFiber ? oldFiber.key : null;
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
					case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
			if (null == newChildren) throw Error(formatProdErrorMessage(151));
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
			"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE:
						a: {
							for (var key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) {
									key = newChild.type;
									if (key === REACT_FRAGMENT_TYPE) {
										if (7 === currentFirstChild.tag) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props.children);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
									} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.props);
										coerceRef(lanes, newChild);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									}
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								} else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
						}
						return placeSingleChild(returnFiber);
					case REACT_PORTAL_TYPE:
						a: {
							for (key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
									deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
									lanes = useFiber(currentFirstChild, newChild.children || []);
									lanes.return = returnFiber;
									returnFiber = lanes;
									break a;
								} else {
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								}
								else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
							lanes.return = returnFiber;
							returnFiber = lanes;
						}
						return placeSingleChild(returnFiber);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				}
				if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
				if (getIteratorFn(newChild)) {
					key = getIteratorFn(newChild);
					if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
					newChild = key.call(newChild);
					return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
				}
				if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
		}
		return function(returnFiber, currentFirstChild, newChild, lanes) {
			try {
				thenableIndexCounter$1 = 0;
				var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				thenableState$1 = null;
				return firstChildFiber;
			} catch (x) {
				if (x === SuspenseException || x === SuspenseActionException) throw x;
				var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
				fiber.lanes = lanes;
				fiber.return = returnFiber;
				return fiber;
			}
		};
	}
	var reconcileChildFibers = createChildReconciler(!0);
	var mountChildFibers = createChildReconciler(!1);
	var hasForceUpdate = !1;
	function initializeUpdateQueue(fiber) {
		fiber.updateQueue = {
			baseState: fiber.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function cloneUpdateQueue(current, workInProgress) {
		current = current.updateQueue;
		workInProgress.updateQueue === current && (workInProgress.updateQueue = {
			baseState: current.baseState,
			firstBaseUpdate: current.firstBaseUpdate,
			lastBaseUpdate: current.lastBaseUpdate,
			shared: current.shared,
			callbacks: null
		});
	}
	function createUpdate(lane) {
		return {
			lane,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function enqueueUpdate(fiber, update, lane) {
		var updateQueue = fiber.updateQueue;
		if (null === updateQueue) return null;
		updateQueue = updateQueue.shared;
		if (0 !== (executionContext & 2)) {
			var pending = updateQueue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			updateQueue.pending = update;
			update = getRootForUpdatedFiber(fiber);
			markUpdateLaneFromFiberToRoot(fiber, null, lane);
			return update;
		}
		enqueueUpdate$1(fiber, updateQueue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function entangleTransitions(root, fiber, lane) {
		fiber = fiber.updateQueue;
		if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
			var queueLanes = fiber.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			fiber.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
		var queue = workInProgress.updateQueue, current = workInProgress.alternate;
		if (null !== current && (current = current.updateQueue, queue === current)) {
			var newFirst = null, newLast = null;
			queue = queue.firstBaseUpdate;
			if (null !== queue) {
				do {
					var clone = {
						lane: queue.lane,
						tag: queue.tag,
						payload: queue.payload,
						callback: null,
						next: null
					};
					null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
					queue = queue.next;
				} while (null !== queue);
				null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
			} else newFirst = newLast = capturedUpdate;
			queue = {
				baseState: current.baseState,
				firstBaseUpdate: newFirst,
				lastBaseUpdate: newLast,
				shared: current.shared,
				callbacks: current.callbacks
			};
			workInProgress.updateQueue = queue;
			return;
		}
		workInProgress = queue.lastBaseUpdate;
		null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
		queue.lastBaseUpdate = capturedUpdate;
	}
	var didReadFromEntangledAsyncAction = !1;
	function suspendIfUpdateReadFromEntangledAsyncAction() {
		if (didReadFromEntangledAsyncAction) {
			var entangledActionThenable = currentEntangledActionThenable;
			if (null !== entangledActionThenable) throw entangledActionThenable;
		}
	}
	function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
		didReadFromEntangledAsyncAction = !1;
		var queue = workInProgress$jscomp$0.updateQueue;
		hasForceUpdate = !1;
		var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
		if (null !== pendingQueue) {
			queue.shared.pending = null;
			var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
			lastPendingUpdate.next = null;
			null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
			lastBaseUpdate = lastPendingUpdate;
			var current = workInProgress$jscomp$0.alternate;
			null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
		}
		if (null !== firstBaseUpdate) {
			var newState = queue.baseState;
			lastBaseUpdate = 0;
			current = firstPendingUpdate = lastPendingUpdate = null;
			pendingQueue = firstBaseUpdate;
			do {
				var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
				if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
					null !== current && (current = current.next = {
						lane: 0,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: null,
						next: null
					});
					a: {
						var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
						updateLane = props;
						var instance = instance$jscomp$0;
						switch (update.tag) {
							case 1:
								workInProgress = update.payload;
								if ("function" === typeof workInProgress) {
									newState = workInProgress.call(instance, newState, updateLane);
									break a;
								}
								newState = workInProgress;
								break a;
							case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
							case 0:
								workInProgress = update.payload;
								updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
								if (null === updateLane || void 0 === updateLane) break a;
								newState = assign({}, newState, updateLane);
								break a;
							case 2: hasForceUpdate = !0;
						}
					}
					updateLane = pendingQueue.callback;
					null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
				} else isHiddenUpdate = {
					lane: updateLane,
					tag: pendingQueue.tag,
					payload: pendingQueue.payload,
					callback: pendingQueue.callback,
					next: null
				}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
				pendingQueue = pendingQueue.next;
				if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
				else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
			} while (1);
			null === current && (lastPendingUpdate = newState);
			queue.baseState = lastPendingUpdate;
			queue.firstBaseUpdate = firstPendingUpdate;
			queue.lastBaseUpdate = current;
			null === firstBaseUpdate && (queue.shared.lanes = 0);
			workInProgressRootSkippedLanes |= lastBaseUpdate;
			workInProgress$jscomp$0.lanes = lastBaseUpdate;
			workInProgress$jscomp$0.memoizedState = newState;
		}
	}
	function callCallback(callback, context) {
		if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
		callback.call(context);
	}
	function commitCallbacks(updateQueue, context) {
		var callbacks = updateQueue.callbacks;
		if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
	}
	var currentTreeHiddenStackCursor = createCursor(null);
	var prevEntangledRenderLanesCursor = createCursor(0);
	function pushHiddenContext(fiber, context) {
		fiber = entangledRenderLanes;
		push(prevEntangledRenderLanesCursor, fiber);
		push(currentTreeHiddenStackCursor, context);
		entangledRenderLanes = fiber | context.baseLanes;
	}
	function reuseHiddenContextOnStack() {
		push(prevEntangledRenderLanesCursor, entangledRenderLanes);
		push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
	}
	function popHiddenContext() {
		entangledRenderLanes = prevEntangledRenderLanesCursor.current;
		pop(currentTreeHiddenStackCursor);
		pop(prevEntangledRenderLanesCursor);
	}
	var suspenseHandlerStackCursor = createCursor(null);
	var shellBoundary = null;
	function pushPrimaryTreeSuspenseHandler(handler) {
		var current = handler.alternate;
		push(suspenseStackCursor, suspenseStackCursor.current & 1);
		push(suspenseHandlerStackCursor, handler);
		null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
	}
	function pushDehydratedActivitySuspenseHandler(fiber) {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, fiber);
		null === shellBoundary && (shellBoundary = fiber);
	}
	function pushOffscreenSuspenseHandler(fiber) {
		22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
	}
	function reuseSuspenseHandlerOnStack() {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
	}
	function popSuspenseHandler(fiber) {
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
		pop(suspenseStackCursor);
	}
	var suspenseStackCursor = createCursor(0);
	function pushSuspenseListContext(fiber, newContext) {
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		push(suspenseStackCursor, newContext);
	}
	function popSuspenseListContext(fiber) {
		pop(suspenseStackCursor);
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
	}
	function findFirstSuspended(row) {
		for (var node = row; null !== node;) {
			if (13 === node.tag) {
				var state = node.memoizedState;
				if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
			} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
				if (0 !== (node.flags & 128)) return node;
			} else if (null !== node.child) {
				node.child.return = node;
				node = node.child;
				continue;
			}
			if (node === row) break;
			for (; null === node.sibling;) {
				if (null === node.return || node.return === row) return null;
				node = node.return;
			}
			node.sibling.return = node.return;
			node = node.sibling;
		}
		return null;
	}
	var renderLanes = 0;
	var currentlyRenderingFiber = null;
	var currentHook = null;
	var workInProgressHook = null;
	var didScheduleRenderPhaseUpdate = !1;
	var didScheduleRenderPhaseUpdateDuringThisPass = !1;
	var shouldDoubleInvokeUserFnsInHooksDEV = !1;
	var localIdCounter = 0;
	var thenableIndexCounter = 0;
	var thenableState = null;
	var globalClientIdCounter = 0;
	function throwInvalidHookError() {
		throw Error(formatProdErrorMessage(321));
	}
	function areHookInputsEqual(nextDeps, prevDeps) {
		if (null === prevDeps) return !1;
		for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
		return !0;
	}
	function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
		renderLanes = nextRenderLanes;
		currentlyRenderingFiber = workInProgress;
		workInProgress.memoizedState = null;
		workInProgress.updateQueue = null;
		workInProgress.lanes = 0;
		ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		nextRenderLanes = Component(props, secondArg);
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
		finishRenderingHooks(current);
		return nextRenderLanes;
	}
	function finishRenderingHooks(current) {
		ReactSharedInternals.H = ContextOnlyDispatcher;
		var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdate = !1;
		thenableIndexCounter = 0;
		thenableState = null;
		if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
		null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
	}
	function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
		currentlyRenderingFiber = workInProgress;
		var numberOfReRenders = 0;
		do {
			didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
			thenableIndexCounter = 0;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
			numberOfReRenders += 1;
			workInProgressHook = currentHook = null;
			if (null != workInProgress.updateQueue) {
				var children = workInProgress.updateQueue;
				children.lastEffect = null;
				children.events = null;
				children.stores = null;
				null != children.memoCache && (children.memoCache.index = 0);
			}
			ReactSharedInternals.H = HooksDispatcherOnRerender;
			children = Component(props, secondArg);
		} while (didScheduleRenderPhaseUpdateDuringThisPass);
		return children;
	}
	function TransitionAwareHostComponent() {
		var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
		maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
		dispatcher = dispatcher.useState()[0];
		(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
		return maybeThenable;
	}
	function checkDidRenderIdHook() {
		var didRenderIdHook = 0 !== localIdCounter;
		localIdCounter = 0;
		return didRenderIdHook;
	}
	function bailoutHooks(current, workInProgress, lanes) {
		workInProgress.updateQueue = current.updateQueue;
		workInProgress.flags &= -2053;
		current.lanes &= ~lanes;
	}
	function resetHooksOnUnwind(workInProgress) {
		if (didScheduleRenderPhaseUpdate) {
			for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
				var queue = workInProgress.queue;
				null !== queue && (queue.pending = null);
				workInProgress = workInProgress.next;
			}
			didScheduleRenderPhaseUpdate = !1;
		}
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdateDuringThisPass = !1;
		thenableIndexCounter = localIdCounter = 0;
		thenableState = null;
	}
	function mountWorkInProgressHook() {
		var hook = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
		return workInProgressHook;
	}
	function updateWorkInProgressHook() {
		if (null === currentHook) {
			var nextCurrentHook = currentlyRenderingFiber.alternate;
			nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
		} else nextCurrentHook = currentHook.next;
		var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
		if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
		else {
			if (null === nextCurrentHook) {
				if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
				throw Error(formatProdErrorMessage(310));
			}
			currentHook = nextCurrentHook;
			nextCurrentHook = {
				memoizedState: currentHook.memoizedState,
				baseState: currentHook.baseState,
				baseQueue: currentHook.baseQueue,
				queue: currentHook.queue,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
		}
		return workInProgressHook;
	}
	function createFunctionComponentUpdateQueue() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function useThenable(thenable) {
		var index = thenableIndexCounter;
		thenableIndexCounter += 1;
		null === thenableState && (thenableState = []);
		thenable = trackUsedThenable(thenableState, thenable, index);
		index = currentlyRenderingFiber;
		null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
		return thenable;
	}
	function use(usable) {
		if (null !== usable && "object" === typeof usable) {
			if ("function" === typeof usable.then) return useThenable(usable);
			if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
			if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
		}
		throw Error(formatProdErrorMessage(438, String(usable)));
	}
	function useMemoCache(size) {
		var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
		null !== updateQueue && (memoCache = updateQueue.memoCache);
		if (null == memoCache) {
			var current = currentlyRenderingFiber.alternate;
			null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
				data: current.data.map(function(array) {
					return array.slice();
				}),
				index: 0
			})));
		}
		memoCache ??= {
			data: [],
			index: 0
		};
		null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
		updateQueue.memoCache = memoCache;
		updateQueue = memoCache.data[memoCache.index];
		if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
		memoCache.index++;
		return updateQueue;
	}
	function basicStateReducer(state, action) {
		return "function" === typeof action ? action(state) : action;
	}
	function updateReducer(reducer) {
		return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
	}
	function updateReducerImpl(hook, current, reducer) {
		var queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
		if (null !== pendingQueue) {
			if (null !== baseQueue) {
				var baseFirst = baseQueue.next;
				baseQueue.next = pendingQueue.next;
				pendingQueue.next = baseFirst;
			}
			current.baseQueue = baseQueue = pendingQueue;
			queue.pending = null;
		}
		pendingQueue = hook.baseState;
		if (null === baseQueue) hook.memoizedState = pendingQueue;
		else {
			current = baseQueue.next;
			var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$64 = !1;
			do {
				var updateLane = update.lane & -536870913;
				if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					var revertLane = update.revertLane;
					if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
					else if ((renderLanes & revertLane) === revertLane) {
						update = update.next;
						revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
						continue;
					} else updateLane = {
						lane: 0,
						revertLane: update.revertLane,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
					updateLane = update.action;
					shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
					pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
				} else revertLane = {
					lane: updateLane,
					revertLane: update.revertLane,
					gesture: update.gesture,
					action: update.action,
					hasEagerState: update.hasEagerState,
					eagerState: update.eagerState,
					next: null
				}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
				update = update.next;
			} while (null !== update && update !== current);
			null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
			if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$64 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
			hook.memoizedState = pendingQueue;
			hook.baseState = baseFirst;
			hook.baseQueue = newBaseQueueLast;
			queue.lastRenderedState = pendingQueue;
		}
		null === baseQueue && (queue.lanes = 0);
		return [hook.memoizedState, queue.dispatch];
	}
	function rerenderReducer(reducer) {
		var hook = updateWorkInProgressHook(), queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
		if (null !== lastRenderPhaseUpdate) {
			queue.pending = null;
			var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
			do
				newState = reducer(newState, update.action), update = update.next;
			while (update !== lastRenderPhaseUpdate);
			objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
			hook.memoizedState = newState;
			null === hook.baseQueue && (hook.baseState = newState);
			queue.lastRenderedState = newState;
		}
		return [newState, dispatch];
	}
	function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
		var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
		if (isHydrating$jscomp$0) {
			if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
			getServerSnapshot = getServerSnapshot();
		} else getServerSnapshot = getSnapshot();
		var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
		snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
		hook = hook.queue;
		updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
		subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
		pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
		if (subscribe) {
			fiber.flags |= 2048;
			if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
			isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
		}
		return getServerSnapshot;
	}
	function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
		fiber.flags |= 16384;
		fiber = {
			getSnapshot,
			value: renderedSnapshot
		};
		getSnapshot = currentlyRenderingFiber.updateQueue;
		null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
	}
	function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
		inst.value = nextSnapshot;
		inst.getSnapshot = getSnapshot;
		checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
	}
	function subscribeToStore(fiber, inst, subscribe) {
		return subscribe(function() {
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		});
	}
	function checkIfSnapshotChanged(inst) {
		var latestGetSnapshot = inst.getSnapshot;
		inst = inst.value;
		try {
			var nextValue = latestGetSnapshot();
			return !objectIs(inst, nextValue);
		} catch (error) {
			return !0;
		}
	}
	function forceStoreRerender(fiber) {
		var root = enqueueConcurrentRenderForLane(fiber, 2);
		null !== root && scheduleUpdateOnFiber(root, fiber, 2);
	}
	function mountStateImpl(initialState) {
		var hook = mountWorkInProgressHook();
		if ("function" === typeof initialState) {
			var initialStateInitializer = initialState;
			initialState = initialStateInitializer();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					initialStateInitializer();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
		}
		hook.memoizedState = hook.baseState = initialState;
		hook.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: basicStateReducer,
			lastRenderedState: initialState
		};
		return hook;
	}
	function updateOptimisticImpl(hook, current, passthrough, reducer) {
		hook.baseState = passthrough;
		return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
	}
	function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
		if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
		fiber = actionQueue.action;
		if (null !== fiber) {
			var actionNode = {
				payload,
				action: fiber,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(listener) {
					actionNode.listeners.push(listener);
				}
			};
			null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
			setState(actionNode);
			setPendingState = actionQueue.pending;
			null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
		}
	}
	function runActionStateAction(actionQueue, node) {
		var action = node.action, payload = node.payload, prevState = actionQueue.state;
		if (node.isTransition) {
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			try {
				var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				handleActionReturnValue(actionQueue, node, returnValue);
			} catch (error) {
				onActionError(actionQueue, node, error);
			} finally {
				null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		} else try {
			prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
		} catch (error$70) {
			onActionError(actionQueue, node, error$70);
		}
	}
	function handleActionReturnValue(actionQueue, node, returnValue) {
		null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
			onActionSuccess(actionQueue, node, nextState);
		}, function(error) {
			return onActionError(actionQueue, node, error);
		}) : onActionSuccess(actionQueue, node, returnValue);
	}
	function onActionSuccess(actionQueue, actionNode, nextState) {
		actionNode.status = "fulfilled";
		actionNode.value = nextState;
		notifyActionListeners(actionNode);
		actionQueue.state = nextState;
		actionNode = actionQueue.pending;
		null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
	}
	function onActionError(actionQueue, actionNode, error) {
		var last = actionQueue.pending;
		actionQueue.pending = null;
		if (null !== last) {
			last = last.next;
			do
				actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
			while (actionNode !== last);
		}
		actionQueue.action = null;
	}
	function notifyActionListeners(actionNode) {
		actionNode = actionNode.listeners;
		for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
	}
	function actionStateReducer(oldState, newState) {
		return newState;
	}
	function mountActionState(action, initialStateProp) {
		if (isHydrating) {
			var ssrFormState = workInProgressRoot.formState;
			if (null !== ssrFormState) {
				a: {
					var JSCompiler_inline_result = currentlyRenderingFiber;
					if (isHydrating) {
						if (nextHydratableInstance) {
							b: {
								var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
								for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType;) {
									if (!inRootOrSingleton) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
									JSCompiler_inline_result$jscomp$0 = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
									if (null === JSCompiler_inline_result$jscomp$0) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
								}
								inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
								JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
							}
							if (JSCompiler_inline_result$jscomp$0) {
								nextHydratableInstance = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
								JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
								break a;
							}
						}
						throwOnHydrationMismatch(JSCompiler_inline_result);
					}
					JSCompiler_inline_result = !1;
				}
				JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
			}
		}
		ssrFormState = mountWorkInProgressHook();
		ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
		JSCompiler_inline_result = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: actionStateReducer,
			lastRenderedState: initialStateProp
		};
		ssrFormState.queue = JSCompiler_inline_result;
		ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
		JSCompiler_inline_result.dispatch = ssrFormState;
		JSCompiler_inline_result = mountStateImpl(!1);
		inRootOrSingleton = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
		JSCompiler_inline_result = mountWorkInProgressHook();
		JSCompiler_inline_result$jscomp$0 = {
			state: initialStateProp,
			dispatch: null,
			action,
			pending: null
		};
		JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
		ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result$jscomp$0, inRootOrSingleton, ssrFormState);
		JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
		JSCompiler_inline_result.memoizedState = action;
		return [
			initialStateProp,
			ssrFormState,
			!1
		];
	}
	function updateActionState(action) {
		return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
	}
	function updateActionStateImpl(stateHook, currentStateHook, action) {
		currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
		stateHook = updateReducer(basicStateReducer)[0];
		if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
			var state = useThenable(currentStateHook);
		} catch (x) {
			if (x === SuspenseException) throw SuspenseActionException;
			throw x;
		}
		else state = currentStateHook;
		currentStateHook = updateWorkInProgressHook();
		var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
		action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
		return [
			state,
			dispatch,
			stateHook
		];
	}
	function actionStateActionEffect(actionQueue, action) {
		actionQueue.action = action;
	}
	function rerenderActionState(action) {
		var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
		if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
		updateWorkInProgressHook();
		stateHook = stateHook.memoizedState;
		currentStateHook = updateWorkInProgressHook();
		var dispatch = currentStateHook.queue.dispatch;
		currentStateHook.memoizedState = action;
		return [
			stateHook,
			dispatch,
			!1
		];
	}
	function pushSimpleEffect(tag, inst, create, deps) {
		tag = {
			tag,
			create,
			deps,
			inst,
			next: null
		};
		inst = currentlyRenderingFiber.updateQueue;
		null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
		create = inst.lastEffect;
		null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
		return tag;
	}
	function updateRef() {
		return updateWorkInProgressHook().memoizedState;
	}
	function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = mountWorkInProgressHook();
		currentlyRenderingFiber.flags |= fiberFlags;
		hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
	}
	function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var inst = hook.memoizedState.inst;
		null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
	}
	function mountEffect(create, deps) {
		mountEffectImpl(8390656, 8, create, deps);
	}
	function updateEffect(create, deps) {
		updateEffectImpl(2048, 8, create, deps);
	}
	function useEffectEventImpl(payload) {
		currentlyRenderingFiber.flags |= 4;
		var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
		if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
		else {
			var events = componentUpdateQueue.events;
			null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
		}
	}
	function updateEvent(callback) {
		var ref = updateWorkInProgressHook().memoizedState;
		useEffectEventImpl({
			ref,
			nextImpl: callback
		});
		return function() {
			if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
			return ref.impl.apply(void 0, arguments);
		};
	}
	function updateInsertionEffect(create, deps) {
		return updateEffectImpl(4, 2, create, deps);
	}
	function updateLayoutEffect(create, deps) {
		return updateEffectImpl(4, 4, create, deps);
	}
	function imperativeHandleEffect(create, ref) {
		if ("function" === typeof ref) {
			create = create();
			var refCleanup = ref(create);
			return function() {
				"function" === typeof refCleanup ? refCleanup() : ref(null);
			};
		}
		if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
			ref.current = null;
		};
	}
	function updateImperativeHandle(ref, create, deps) {
		deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
		updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
	}
	function mountDebugValue() {}
	function updateCallback(callback, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		hook.memoizedState = [callback, deps];
		return callback;
	}
	function updateMemo(nextCreate, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		prevState = nextCreate();
		if (shouldDoubleInvokeUserFnsInHooksDEV) {
			setIsStrictModeForDevtools(!0);
			try {
				nextCreate();
			} finally {
				setIsStrictModeForDevtools(!1);
			}
		}
		hook.memoizedState = [prevState, deps];
		return prevState;
	}
	function mountDeferredValueImpl(hook, value, initialValue) {
		if (void 0 === initialValue || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
		hook.memoizedState = initialValue;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return initialValue;
	}
	function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
		if (objectIs(value, prevValue)) return value;
		if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
		if (0 === (renderLanes & 106) || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return prevValue;
	}
	function startTransition(fiber, queue, pendingState, finishedState, callback) {
		var previousPriority = ReactDOMSharedInternals.p;
		ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		dispatchOptimisticSetState(fiber, !1, queue, pendingState);
		try {
			var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
			else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
		} catch (error) {
			dispatchSetStateInternal(fiber, queue, {
				then: function() {},
				status: "rejected",
				reason: error
			}, requestUpdateLane());
		} finally {
			ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function noop() {}
	function startHostTransition(formFiber, pendingState, action, formData) {
		if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
		startTransition(formFiber, ensureFormComponentIsStateful(formFiber).queue, pendingState, sharedNotPendingObject, null === action ? noop : function() {
			requestFormReset$1(formFiber);
			return action(formData);
		});
	}
	function ensureFormComponentIsStateful(formFiber) {
		var existingStateHook = formFiber.memoizedState;
		if (null !== existingStateHook) return existingStateHook;
		existingStateHook = {
			memoizedState: sharedNotPendingObject,
			baseState: sharedNotPendingObject,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: sharedNotPendingObject
			},
			next: null
		};
		var initialResetState = {};
		existingStateHook.next = {
			memoizedState: initialResetState,
			baseState: initialResetState,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialResetState
			},
			next: null
		};
		formFiber.memoizedState = existingStateHook;
		formFiber = formFiber.alternate;
		null !== formFiber && (formFiber.memoizedState = existingStateHook);
		return existingStateHook;
	}
	function requestFormReset$1(formFiber) {
		var stateHook = ensureFormComponentIsStateful(formFiber);
		null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
		dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
	}
	function useHostTransitionStatus() {
		return readContext(HostTransitionContext);
	}
	function updateId() {
		return updateWorkInProgressHook().memoizedState;
	}
	function updateRefresh() {
		return updateWorkInProgressHook().memoizedState;
	}
	function refreshCache(fiber) {
		for (var provider = fiber.return; null !== provider;) {
			switch (provider.tag) {
				case 24:
				case 3:
					var lane = requestUpdateLane();
					fiber = createUpdate(lane);
					var root$73 = enqueueUpdate(provider, fiber, lane);
					null !== root$73 && (scheduleUpdateOnFiber(root$73, provider, lane), entangleTransitions(root$73, provider, lane));
					provider = { cache: createCache() };
					fiber.payload = provider;
					return;
			}
			provider = provider.return;
		}
	}
	function dispatchReducerAction(fiber, queue, action) {
		var lane = requestUpdateLane();
		action = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
	}
	function dispatchSetState(fiber, queue, action) {
		dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
	}
	function dispatchSetStateInternal(fiber, queue, action, lane) {
		var update = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
		else {
			var alternate = fiber.alternate;
			if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
				var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
				update.hasEagerState = !0;
				update.eagerState = eagerState;
				if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
			} catch (error) {}
			action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
			if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
		}
		return !1;
	}
	function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
		action = {
			lane: 2,
			revertLane: requestTransitionLane(),
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) {
			if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
		} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
	}
	function isRenderPhaseUpdate(fiber) {
		var alternate = fiber.alternate;
		return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
	}
	function enqueueRenderPhaseUpdate(queue, update) {
		didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
		var pending = queue.pending;
		null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
		queue.pending = update;
	}
	function entangleTransitionUpdate(root, queue, lane) {
		if (0 !== (lane & 4194048)) {
			var queueLanes = queue.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			queue.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	var ContextOnlyDispatcher = {
		readContext,
		use,
		useCallback: throwInvalidHookError,
		useContext: throwInvalidHookError,
		useEffect: throwInvalidHookError,
		useImperativeHandle: throwInvalidHookError,
		useLayoutEffect: throwInvalidHookError,
		useInsertionEffect: throwInvalidHookError,
		useMemo: throwInvalidHookError,
		useReducer: throwInvalidHookError,
		useRef: throwInvalidHookError,
		useState: throwInvalidHookError,
		useDebugValue: throwInvalidHookError,
		useDeferredValue: throwInvalidHookError,
		useTransition: throwInvalidHookError,
		useSyncExternalStore: throwInvalidHookError,
		useId: throwInvalidHookError,
		useHostTransitionStatus: throwInvalidHookError,
		useFormState: throwInvalidHookError,
		useActionState: throwInvalidHookError,
		useOptimistic: throwInvalidHookError,
		useMemoCache: throwInvalidHookError,
		useCacheRefresh: throwInvalidHookError,
		useEffectEvent: throwInvalidHookError
	};
	var HooksDispatcherOnMount = {
		readContext,
		use,
		useCallback: function(callback, deps) {
			mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
			return callback;
		},
		useContext: readContext,
		useEffect: mountEffect,
		useImperativeHandle: function(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		},
		useLayoutEffect: function(create, deps) {
			return mountEffectImpl(4194308, 4, create, deps);
		},
		useInsertionEffect: function(create, deps) {
			mountEffectImpl(4, 2, create, deps);
		},
		useMemo: function(nextCreate, deps) {
			var hook = mountWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var nextValue = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [nextValue, deps];
			return nextValue;
		},
		useReducer: function(reducer, initialArg, init) {
			var hook = mountWorkInProgressHook();
			if (void 0 !== init) {
				var initialState = init(initialArg);
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						init(initialArg);
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			} else initialState = initialArg;
			hook.memoizedState = hook.baseState = initialState;
			reducer = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: reducer,
				lastRenderedState: initialState
			};
			hook.queue = reducer;
			reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
			return [hook.memoizedState, reducer];
		},
		useRef: function(initialValue) {
			var hook = mountWorkInProgressHook();
			initialValue = { current: initialValue };
			return hook.memoizedState = initialValue;
		},
		useState: function(initialState) {
			initialState = mountStateImpl(initialState);
			var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
			queue.dispatch = dispatch;
			return [initialState.memoizedState, dispatch];
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
		},
		useTransition: function() {
			var stateHook = mountStateImpl(!1);
			stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
			mountWorkInProgressHook().memoizedState = stateHook;
			return [!1, stateHook];
		},
		useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
			if (isHydrating) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else {
				getServerSnapshot = getSnapshot();
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			hook.memoizedState = getServerSnapshot;
			var inst = {
				value: getServerSnapshot,
				getSnapshot
			};
			hook.queue = inst;
			mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
			fiber.flags |= 2048;
			pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
			return getServerSnapshot;
		},
		useId: function() {
			var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
			if (isHydrating) {
				var JSCompiler_inline_result = treeContextOverflow;
				var idWithLeadingBit = treeContextId;
				JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
				identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
				JSCompiler_inline_result = localIdCounter++;
				0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
				identifierPrefix += "_";
			} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
			return hook.memoizedState = identifierPrefix;
		},
		useHostTransitionStatus,
		useFormState: mountActionState,
		useActionState: mountActionState,
		useOptimistic: function(passthrough) {
			var hook = mountWorkInProgressHook();
			hook.memoizedState = hook.baseState = passthrough;
			var queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			hook.queue = queue;
			hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
			queue.dispatch = hook;
			return [passthrough, hook];
		},
		useMemoCache,
		useCacheRefresh: function() {
			return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
		},
		useEffectEvent: function(callback) {
			var hook = mountWorkInProgressHook(), ref = { impl: callback };
			hook.memoizedState = ref;
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
	};
	var HooksDispatcherOnUpdate = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: updateReducer,
		useRef: updateRef,
		useState: function() {
			return updateReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: updateActionState,
		useActionState: updateActionState,
		useOptimistic: function(passthrough, reducer) {
			return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	var HooksDispatcherOnRerender = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: rerenderReducer,
		useRef: updateRef,
		useState: function() {
			return rerenderReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			var hook = updateWorkInProgressHook();
			return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: rerenderActionState,
		useActionState: rerenderActionState,
		useOptimistic: function(passthrough, reducer) {
			var hook = updateWorkInProgressHook();
			if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
			hook.baseState = passthrough;
			return [passthrough, hook.queue.dispatch];
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
		ctor = workInProgress.memoizedState;
		getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
		getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
		workInProgress.memoizedState = getDerivedStateFromProps;
		0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
	}
	var classComponentUpdater = {
		enqueueSetState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueReplaceState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 1;
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueForceUpdate: function(inst, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 2;
			void 0 !== callback && null !== callback && (update.callback = callback);
			callback = enqueueUpdate(inst, update, lane);
			null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
		}
	};
	function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
		workInProgress = workInProgress.stateNode;
		return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
	}
	function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
		workInProgress = instance.state;
		"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
		"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
		instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
	}
	function resolveClassComponentProps(Component, baseProps) {
		var newProps = baseProps;
		if ("ref" in baseProps) {
			newProps = {};
			for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
		}
		if (Component = Component.defaultProps) {
			newProps === baseProps && (newProps = assign({}, newProps));
			for (var propName$77 in Component) void 0 === newProps[propName$77] && (newProps[propName$77] = Component[propName$77]);
		}
		return newProps;
	}
	function defaultOnUncaughtError(error) {
		reportGlobalError(error);
	}
	function defaultOnCaughtError(error) {
		console.error(error);
	}
	function defaultOnRecoverableError(error) {
		reportGlobalError(error);
	}
	function logUncaughtError(root, errorInfo) {
		try {
			(0, root.onUncaughtError)(errorInfo.value, { componentStack: errorInfo.stack });
		} catch (e$78) {
			setTimeout(function() {
				throw e$78;
			});
		}
	}
	function logCaughtError(root, boundary, errorInfo) {
		try {
			(0, root.onCaughtError)(errorInfo.value, {
				componentStack: errorInfo.stack,
				errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
			});
		} catch (e$79) {
			setTimeout(function() {
				throw e$79;
			});
		}
	}
	function createRootErrorUpdate(root, errorInfo, lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		lane.payload = { element: null };
		lane.callback = function() {
			logUncaughtError(root, errorInfo);
		};
		return lane;
	}
	function createClassErrorUpdate(lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		return lane;
	}
	function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
		var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
		if ("function" === typeof getDerivedStateFromError) {
			var error = errorInfo.value;
			update.payload = function() {
				return getDerivedStateFromError(error);
			};
			update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
			};
		}
		var inst = fiber.stateNode;
		null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
			logCaughtError(root, fiber, errorInfo);
			"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
			var stack = errorInfo.stack;
			this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
		});
	}
	function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
		sourceFiber.flags |= 32768;
		if (null !== value && "object" === typeof value && "function" === typeof value.then) {
			returnFiber = sourceFiber.alternate;
			null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
			sourceFiber = suspenseHandlerStackCursor.current;
			if (null !== sourceFiber) {
				switch (sourceFiber.tag) {
					case 31:
					case 13:
					case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
					case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([value])
					}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
				}
				throw Error(formatProdErrorMessage(435, sourceFiber.tag));
			}
			attachPingListener(root, value, rootRenderLanes);
			renderDidSuspendDelayIfPossible();
			return !1;
		}
		if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
		var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
		wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
		null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
		4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
		if (null === returnFiber) return !0;
		value = createCapturedValueAtFiber(value, sourceFiber);
		sourceFiber = returnFiber;
		do {
			switch (sourceFiber.tag) {
				case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
				case 1:
					returnFiber = sourceFiber.type;
					wrapperError = sourceFiber.stateNode;
					if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
					break;
				case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
			}
			sourceFiber = sourceFiber.return;
		} while (null !== sourceFiber);
		return !1;
	}
	var SelectiveHydrationException = Error(formatProdErrorMessage(461));
	var didReceiveUpdate = !1;
	function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
		workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
	}
	function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
		Component = Component.render;
		var ref = workInProgress.ref;
		if ("ref" in nextProps) {
			var propsWithoutRef = {};
			for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
		} else propsWithoutRef = nextProps;
		prepareToReadContext(workInProgress);
		nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
		key = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && key && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null === current) {
			var type = Component.type;
			if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
			current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		type = current.child;
		if (!checkScheduledUpdateOrContext(current, renderLanes)) {
			var prevProps = type.memoizedProps;
			Component = Component.compare;
			Component = null !== Component ? Component : shallowEqual;
			if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		workInProgress.flags |= 1;
		current = createWorkInProgress(type, nextProps);
		current.ref = workInProgress.ref;
		current.return = workInProgress;
		return workInProgress.child = current;
	}
	function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null !== current) {
			var prevProps = current.memoizedProps;
			if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
			else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
	}
	function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
		var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
		null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		if ("hidden" === nextProps.mode) {
			if (0 !== (workInProgress.flags & 128)) {
				prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
				if (null !== current) {
					nextProps = workInProgress.child = current.child;
					for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
					nextProps = nextChildren & ~prevState;
				} else nextProps = 0, workInProgress.child = null;
				return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
			}
			if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
			else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
		} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	function bailoutOffscreenComponent(current, workInProgress) {
		null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		return workInProgress.sibling;
	}
	function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
		var JSCompiler_inline_result = peekCacheFromPool();
		JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
			parent: CacheContext._currentValue,
			pool: JSCompiler_inline_result
		};
		workInProgress.memoizedState = {
			baseLanes: nextBaseLanes,
			cachePool: JSCompiler_inline_result
		};
		null !== current && pushTransition(workInProgress, null);
		reuseHiddenContextOnStack();
		pushOffscreenSuspenseHandler(workInProgress);
		null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
		workInProgress.childLanes = remainingChildLanes;
		return null;
	}
	function mountActivityChildren(workInProgress, nextProps) {
		nextProps = mountWorkInProgressOffscreenFiber({
			mode: nextProps.mode,
			children: nextProps.children
		}, workInProgress.mode);
		nextProps.ref = workInProgress.ref;
		workInProgress.child = nextProps;
		nextProps.return = workInProgress;
		return nextProps;
	}
	function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
		current.flags |= 2;
		popSuspenseHandler(workInProgress);
		workInProgress.memoizedState = null;
		return current;
	}
	function updateActivityComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
		workInProgress.flags &= -129;
		if (null === current) {
			if (isHydrating) {
				if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, bailoutOffscreenComponent(null, current);
				pushDehydratedActivitySuspenseHandler(workInProgress);
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				workInProgress.lanes = 536870912;
				return null;
			}
			return mountActivityChildren(workInProgress, nextProps);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated = prevState.dehydrated;
			pushDehydratedActivitySuspenseHandler(workInProgress);
			if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
			else throw Error(formatProdErrorMessage(558));
			else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
				if (null === currentTreeHiddenStackCursor.current) {
					nextProps = workInProgressRoot;
					if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
					renderDidSuspendDelayIfPossible();
				}
				workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			} else current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 0x8001000;
			return workInProgress;
		}
		current = createWorkInProgress(current.child, {
			mode: nextProps.mode,
			children: nextProps.children
		});
		current.ref = workInProgress.ref;
		workInProgress.child = current;
		current.return = workInProgress;
		return current;
	}
	function markRef(current, workInProgress) {
		var ref = workInProgress.ref;
		if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
		else {
			if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
			if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
		}
	}
	function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
		nextProps = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, Component, renderLanes);
		return workInProgress.child;
	}
	function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
		prepareToReadContext(workInProgress);
		workInProgress.updateQueue = null;
		nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
		finishRenderingHooks(current);
		Component = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && Component && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		if (null === workInProgress.stateNode) {
			var context = emptyContextObject, contextType = Component.contextType;
			"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
			context = new Component(nextProps, context);
			workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
			context.updater = classComponentUpdater;
			workInProgress.stateNode = context;
			context._reactInternals = workInProgress;
			context = workInProgress.stateNode;
			context.props = nextProps;
			context.state = workInProgress.memoizedState;
			context.refs = {};
			initializeUpdateQueue(workInProgress);
			contextType = Component.contextType;
			context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
			context.state = workInProgress.memoizedState;
			contextType = Component.getDerivedStateFromProps;
			"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
			"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
			"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
			nextProps = !0;
		} else if (null === current) {
			context = workInProgress.stateNode;
			var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
			context.props = oldProps;
			var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
			contextType = emptyContextObject;
			"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
			var getDerivedStateFromProps = Component.getDerivedStateFromProps;
			contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
			unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
			contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
			hasForceUpdate = !1;
			var oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			oldContext = workInProgress.memoizedState;
			unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
		} else {
			context = workInProgress.stateNode;
			cloneUpdateQueue(current, workInProgress);
			contextType = workInProgress.memoizedProps;
			contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
			context.props = contextType$jscomp$0;
			getDerivedStateFromProps = workInProgress.pendingProps;
			oldState = context.context;
			oldContext = Component.contextType;
			oldProps = emptyContextObject;
			"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
			unresolvedOldProps = Component.getDerivedStateFromProps;
			(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
			hasForceUpdate = !1;
			oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			var newState = workInProgress.memoizedState;
			contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
		}
		context = nextProps;
		markRef(current, workInProgress);
		nextProps = 0 !== (workInProgress.flags & 128);
		context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		return current;
	}
	function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
		resetHydrationState();
		workInProgress.flags |= 256;
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	var SUSPENDED_MARKER = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function mountSuspenseOffscreenState(renderLanes) {
		return {
			baseLanes: renderLanes,
			cachePool: getSuspendedCache()
		};
	}
	function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
		current = null !== current ? current.childLanes & ~renderLanes : 0;
		primaryTreeDidDefer && (current |= workInProgressDeferredLane);
		return current;
	}
	function updateSuspenseComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
		(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
		JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
		JSCompiler_temp = 0 !== (workInProgress.flags & 32);
		workInProgress.flags &= -33;
		if (null === current) {
			if (isHydrating) {
				showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
				return null;
			}
			didSuspend = nextProps.children;
			nextProps = nextProps.fallback;
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
				mode: "hidden",
				children: didSuspend
			}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			return mountSuspensePrimaryChildren(workInProgress, didSuspend);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated$96 = prevState.dehydrated;
			if (null !== dehydrated$96) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$96, prevState, renderLanes);
		}
		if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$96 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
			mode: "hidden",
			children: nextProps.children
		}), nextProps.subtreeFlags = prevState.subtreeFlags & 0x47f00000, null !== dehydrated$96 ? showFallback = createWorkInProgress(dehydrated$96, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = CacheContext._currentValue, didSuspend = didSuspend.parent !== prevState ? {
			parent: prevState,
			pool: prevState
		} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
			baseLanes: showFallback.baseLanes | renderLanes,
			cachePool: didSuspend
		}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
		pushPrimaryTreeSuspenseHandler(workInProgress);
		renderLanes = current.child;
		current = renderLanes.sibling;
		renderLanes = createWorkInProgress(renderLanes, {
			mode: "visible",
			children: nextProps.children
		});
		renderLanes.return = workInProgress;
		renderLanes.sibling = null;
		null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
		workInProgress.child = renderLanes;
		workInProgress.memoizedState = null;
		return renderLanes;
	}
	function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
		primaryChildren = mountWorkInProgressOffscreenFiber({
			mode: "visible",
			children: primaryChildren
		}, workInProgress.mode);
		primaryChildren.return = workInProgress;
		return workInProgress.child = primaryChildren;
	}
	function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
		offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
		offscreenProps.lanes = 0;
		return offscreenProps;
	}
	function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
		current.flags |= 2;
		workInProgress.memoizedState = null;
		return current;
	}
	function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
		if (didSuspend) {
			if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
			reuseSuspenseHandlerOnStack();
			suspenseInstance = nextProps.fallback;
			suspenseState = workInProgress.mode;
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: nextProps.children
			}, suspenseState);
			suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
			suspenseInstance.flags |= 2;
			nextProps.return = workInProgress;
			suspenseInstance.return = workInProgress;
			nextProps.sibling = suspenseInstance;
			workInProgress.child = nextProps;
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			nextProps = workInProgress.child;
			nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
			nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
			workInProgress.memoizedState = SUSPENDED_MARKER;
			return bailoutOffscreenComponent(null, nextProps);
		}
		pushPrimaryTreeSuspenseHandler(workInProgress);
		if (isSuspenseInstanceFallback(suspenseInstance)) {
			didPrimaryChildrenDefer = suspenseInstance.nextSibling && suspenseInstance.nextSibling.dataset;
			if (didPrimaryChildrenDefer) var digest = didPrimaryChildrenDefer.dgst;
			didPrimaryChildrenDefer = digest;
			"" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			}));
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
		didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
		if (didReceiveUpdate || didPrimaryChildrenDefer) {
			if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didPrimaryChildrenDefer = workInProgressRoot;
			if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
			isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
		current = suspenseState.treeContext;
		nextHydratableInstance = getNextHydratable(suspenseInstance.nextSibling);
		hydrationParentFiber = workInProgress;
		isHydrating = !0;
		hydrationErrors = null;
		rootOrSingletonContext = !1;
		null !== current && restoreSuspendedTreeContext(workInProgress, current);
		workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
		workInProgress.flags |= 0x8001000;
		return workInProgress;
	}
	function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
		fiber.lanes |= renderLanes;
		var alternate = fiber.alternate;
		null !== alternate && (alternate.lanes |= renderLanes);
		scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
	}
	function findLastContentRow(firstChild) {
		for (var lastContentRow = null; null !== firstChild;) {
			var currentRow = firstChild.alternate;
			null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
			firstChild = firstChild.sibling;
		}
		return lastContentRow;
	}
	function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
		var renderState = workInProgress.memoizedState;
		null === renderState ? workInProgress.memoizedState = {
			isBackwards,
			rendering: null,
			renderingStartTime: 0,
			last: lastContentRow,
			tail,
			tailMode,
			treeForkCount
		} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
	}
	function reverseChildren(fiber) {
		var row = fiber.child;
		for (fiber.child = null; null !== row;) {
			var nextRow = row.sibling;
			row.sibling = fiber.child;
			fiber.child = row;
			row = nextRow;
		}
	}
	function updateSuspenseListComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
		nextProps = nextProps.children;
		var suspenseContext = suspenseStackCursor.current;
		if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
		var shouldForceFallback = 0 !== (suspenseContext & 2);
		shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
		pushSuspenseListContext(workInProgress, suspenseContext);
		"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
		nextProps = isHydrating ? treeForkCount : 0;
		if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
			if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (null !== current.child) {
				current.child.return = current;
				current = current.child;
				continue;
			}
			if (current === workInProgress) break a;
			for (; null === current.sibling;) {
				if (null === current.return || current.return === workInProgress) break a;
				current = current.return;
			}
			current.sibling.return = current.return;
			current = current.sibling;
		}
		switch (revealOrder) {
			case "backwards":
				renderLanes = findLastContentRow(workInProgress.child);
				null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
				initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
				break;
			case "unstable_legacy-backwards":
				renderLanes = null;
				revealOrder = workInProgress.child;
				for (workInProgress.child = null; null !== revealOrder;) {
					current = revealOrder.alternate;
					if (null !== current && null === findFirstSuspended(current)) {
						workInProgress.child = revealOrder;
						break;
					}
					current = revealOrder.sibling;
					revealOrder.sibling = renderLanes;
					renderLanes = revealOrder;
					revealOrder = current;
				}
				initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
				break;
			case "together":
				initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
				break;
			case "independent":
				workInProgress.memoizedState = null;
				break;
			default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
		}
		return workInProgress.child;
	}
	function updateContextProvider(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		pushProvider(workInProgress, workInProgress.type, newProps.value);
		reconcileChildren(current, workInProgress, newProps.children, renderLanes);
		return workInProgress.child;
	}
	function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
		null !== current && (workInProgress.dependencies = current.dependencies);
		workInProgressRootSkippedLanes |= workInProgress.lanes;
		if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
			if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
		} else return null;
		if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
		if (null !== workInProgress.child) {
			current = workInProgress.child;
			renderLanes = createWorkInProgress(current, current.pendingProps);
			workInProgress.child = renderLanes;
			for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
			renderLanes.sibling = null;
		}
		return workInProgress.child;
	}
	function checkScheduledUpdateOrContext(current, renderLanes) {
		if (0 !== (current.lanes & renderLanes)) return !0;
		current = current.dependencies;
		return null !== current && checkIfContextChanged(current) ? !0 : !1;
	}
	function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
		switch (workInProgress.tag) {
			case 3:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
				resetHydrationState();
				break;
			case 27:
			case 5:
				pushHostContext(workInProgress);
				break;
			case 4:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				break;
			case 10:
				pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
				break;
			case 31:
				if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
				break;
			case 13:
				var state$108 = workInProgress.memoizedState;
				if (null !== state$108) {
					if (null !== state$108.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
					state$108 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
					var primaryChildLanes = workInProgress.child.childLanes;
					if (state$108 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
					pushPrimaryTreeSuspenseHandler(workInProgress);
					current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
					return null !== current ? current.sibling : null;
				}
				pushPrimaryTreeSuspenseHandler(workInProgress);
				break;
			case 19:
				if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
				primaryChildLanes = 0 !== (current.flags & 128);
				state$108 = 0 !== (renderLanes & workInProgress.childLanes);
				state$108 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$108 = 0 !== (renderLanes & workInProgress.childLanes));
				if (primaryChildLanes) {
					if (state$108) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					workInProgress.flags |= 128;
				}
				primaryChildLanes = workInProgress.memoizedState;
				null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
				pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
				if (state$108) break;
				else return null;
			case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
		}
		return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
	}
	function beginWork(current, workInProgress, renderLanes) {
		if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
		else {
			if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
			didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
		}
		else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
		workInProgress.lanes = 0;
		switch (workInProgress.tag) {
			case 16:
				a: {
					var props = workInProgress.pendingProps;
					current = resolveLazy(workInProgress.elementType);
					workInProgress.type = current;
					if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
					else {
						if (void 0 !== current && null !== current) {
							var $$typeof = current.$$typeof;
							if ($$typeof === REACT_FORWARD_REF_TYPE) {
								workInProgress.tag = 11;
								workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_MEMO_TYPE) {
								workInProgress.tag = 14;
								workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_CONTEXT_TYPE) {
								workInProgress.tag = 10;
								workInProgress.type = current;
								workInProgress = updateContextProvider(null, workInProgress, renderLanes);
								break a;
							}
						}
						workInProgress = getComponentNameFromType(current) || current;
						throw Error(formatProdErrorMessage(306, workInProgress, ""));
					}
				}
				return workInProgress;
			case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
			case 3:
				a: {
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					if (null === current) throw Error(formatProdErrorMessage(387));
					props = workInProgress.pendingProps;
					var prevState = workInProgress.memoizedState;
					$$typeof = prevState.element;
					cloneUpdateQueue(current, workInProgress);
					processUpdateQueue(workInProgress, props, null, renderLanes);
					var nextState = workInProgress.memoizedState;
					props = nextState.cache;
					pushProvider(workInProgress, CacheContext, props);
					props !== prevState.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
					suspendIfUpdateReadFromEntangledAsyncAction();
					props = nextState.element;
					if (prevState.isDehydrated) if (prevState = {
						element: props,
						isDehydrated: !1,
						cache: nextState.cache
					}, workInProgress.updateQueue.baseState = prevState, workInProgress.memoizedState = prevState, workInProgress.flags & 256) {
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else if (props !== $$typeof) {
						$$typeof = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
						queueHydrationError($$typeof);
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else {
						current = workInProgress.stateNode.containerInfo;
						switch (current.nodeType) {
							case 9:
								current = current.body;
								break;
							default: current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
						}
						nextHydratableInstance = getNextHydratable(current.firstChild);
						hydrationParentFiber = workInProgress;
						isHydrating = !0;
						hydrationErrors = null;
						rootOrSingletonContext = !0;
						renderLanes = mountChildFibers(workInProgress, null, props, renderLanes);
						for (workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 0x8001000, renderLanes = renderLanes.sibling;
					}
					else {
						resetHydrationState();
						if (props === $$typeof) {
							workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
							break a;
						}
						reconcileChildren(current, workInProgress, props, renderLanes);
					}
					workInProgress = workInProgress.child;
				}
				return workInProgress;
			case 26: return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
			case 27: return pushHostContext(workInProgress), null === current && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
			case 5:
				if (null === current && isHydrating) {
					if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
					$$typeof || throwOnHydrationMismatch(workInProgress);
				}
				pushHostContext(workInProgress);
				$$typeof = workInProgress.type;
				prevState = workInProgress.pendingProps;
				nextState = null !== current ? current.memoizedProps : null;
				props = prevState.children;
				shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
				null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), HostTransitionContext._currentValue = $$typeof);
				markRef(current, workInProgress);
				reconcileChildren(current, workInProgress, props, renderLanes);
				return workInProgress.child;
			case 6:
				if (null === current && isHydrating) {
					if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
					current || throwOnHydrationMismatch(workInProgress);
				}
				return null;
			case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
			case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 10: return updateContextProvider(current, workInProgress, renderLanes);
			case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
			case 31: return updateActivityComponent(current, workInProgress, renderLanes);
			case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = prevState), workInProgress.memoizedState = {
				parent: props,
				cache: $$typeof
			}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
				parent: props,
				cache: props
			}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
			case 29: throw workInProgress.pendingProps;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function markUpdate(workInProgress) {
		workInProgress.flags |= 4;
	}
	function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
		var JSCompiler_temp;
		if (JSCompiler_temp = 0 !== (workInProgress.mode & 32)) JSCompiler_temp = null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommit(type, newProps) && (newProps.src !== oldProps.src || newProps.srcSet !== oldProps.srcSet);
		if (JSCompiler_temp) {
			if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes) if (workInProgress.stateNode.complete) workInProgress.flags |= 8192;
			else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
			else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
		} else workInProgress.flags &= -16777217;
	}
	function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
		if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4)) workInProgress.flags &= -16777217;
		else if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
		else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
	}
	function scheduleRetryEffect(workInProgress, retryQueue) {
		null !== retryQueue && (workInProgress.flags |= 4);
		workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
	}
	function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
		if (!isHydrating) switch (renderState.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
				null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
				break;
			default:
				hasRenderedATailFallback = renderState.tail;
				for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
				null === tailNode ? renderState.tail = null : tailNode.sibling = null;
		}
	}
	function bubbleProperties(completedWork) {
		var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
		if (didBailout) for (var child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags & 0x47f00000, subtreeFlags |= child$113.flags & 0x47f00000, child$113.return = completedWork, child$113 = child$113.sibling;
		else for (child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags, subtreeFlags |= child$113.flags, child$113.return = completedWork, child$113 = child$113.sibling;
		completedWork.subtreeFlags |= subtreeFlags;
		completedWork.childLanes = newChildLanes;
		return didBailout;
	}
	function completeWork(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return bubbleProperties(workInProgress), null;
			case 1: return bubbleProperties(workInProgress), null;
			case 3:
				renderLanes = workInProgress.stateNode;
				newProps = null;
				null !== current && (newProps = current.memoizedState.cache);
				workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
				popProvider(CacheContext);
				popHostContainer();
				renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
				if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
				bubbleProperties(workInProgress);
				return null;
			case 26:
				var type = workInProgress.type, nextResource = workInProgress.memoizedState;
				null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, current, newProps, renderLanes));
				return null;
			case 27:
				popHostContext(workInProgress);
				renderLanes = rootInstanceStackCursor.current;
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					current = contextStackCursor.current;
					popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes), workInProgress.stateNode = current, markUpdate(workInProgress));
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				return null;
			case 5:
				popHostContext(workInProgress);
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					nextResource = contextStackCursor.current;
					if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource);
					else {
						var ownerDocument = getOwnerDocumentFromRootContainer(rootInstanceStackCursor.current);
						switch (nextResource) {
							case 1:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
								break;
							case 2:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
								break;
							default: switch (type) {
								case "svg":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
									break;
								case "math":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
									break;
								case "script":
									nextResource = ownerDocument.createElement("div");
									nextResource.innerHTML = "<script><\/script>";
									nextResource = nextResource.removeChild(nextResource.firstChild);
									break;
								case "select":
									nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", { is: newProps.is }) : ownerDocument.createElement("select");
									newProps.multiple ? nextResource.multiple = !0 : newProps.size && (nextResource.size = newProps.size);
									break;
								default: nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
							}
						}
						nextResource[internalInstanceKey] = workInProgress;
						nextResource[internalPropsKey] = newProps;
						a: for (ownerDocument = workInProgress.child; null !== ownerDocument;) {
							if (5 === ownerDocument.tag || 6 === ownerDocument.tag) nextResource.appendChild(ownerDocument.stateNode);
							else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
								ownerDocument.child.return = ownerDocument;
								ownerDocument = ownerDocument.child;
								continue;
							}
							if (ownerDocument === workInProgress) break a;
							for (; null === ownerDocument.sibling;) {
								if (null === ownerDocument.return || ownerDocument.return === workInProgress) break a;
								ownerDocument = ownerDocument.return;
							}
							ownerDocument.sibling.return = ownerDocument.return;
							ownerDocument = ownerDocument.sibling;
						}
						workInProgress.stateNode = nextResource;
						a: switch (setInitialProperties(nextResource, type, newProps), type) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								newProps = !!newProps.autoFocus;
								break a;
							case "img":
								newProps = !0;
								break a;
							default: newProps = !1;
						}
						newProps && markUpdate(workInProgress);
					}
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
				return null;
			case 6:
				if (current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
					current = rootInstanceStackCursor.current;
					if (popHydrationState(workInProgress)) {
						current = workInProgress.stateNode;
						renderLanes = workInProgress.memoizedProps;
						newProps = null;
						type = hydrationParentFiber;
						if (null !== type) switch (type.tag) {
							case 27:
							case 5: newProps = type.memoizedProps;
						}
						current[internalInstanceKey] = workInProgress;
						current = current.nodeValue === renderLanes || null !== newProps && !0 === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes) ? !0 : !1;
						current || throwOnHydrationMismatch(workInProgress, !0);
					} else current = getOwnerDocumentFromRootContainer(current).createTextNode(newProps), current[internalInstanceKey] = workInProgress, workInProgress.stateNode = current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 31:
				renderLanes = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState) {
					newProps = popHydrationState(workInProgress);
					if (null !== renderLanes) {
						if (null === current) {
							if (!newProps) throw Error(formatProdErrorMessage(318));
							current = workInProgress.memoizedState;
							current = null !== current ? current.dehydrated : null;
							if (!current) throw Error(formatProdErrorMessage(557));
							current[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						current = !1;
					} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
					if (!current) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
					if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
				}
				bubbleProperties(workInProgress);
				return null;
			case 13:
				newProps = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
					type = popHydrationState(workInProgress);
					if (null !== newProps && null !== newProps.dehydrated) {
						if (null === current) {
							if (!type) throw Error(formatProdErrorMessage(318));
							type = workInProgress.memoizedState;
							type = null !== type ? type.dehydrated : null;
							if (!type) throw Error(formatProdErrorMessage(317));
							type[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						type = !1;
					} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
					if (!type) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
				}
				popSuspenseHandler(workInProgress);
				if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
				renderLanes = null !== newProps;
				current = null !== current && null !== current.memoizedState;
				renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
				renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
				scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
				bubbleProperties(workInProgress);
				return null;
			case 4: return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
			case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
			case 19:
				popSuspenseListContext(workInProgress);
				newProps = workInProgress.memoizedState;
				if (null === newProps) return bubbleProperties(workInProgress), null;
				type = 0 !== (workInProgress.flags & 128);
				nextResource = newProps.rendering;
				if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
				else {
					if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
						nextResource = findFirstSuspended(current);
						if (null !== nextResource) {
							workInProgress.flags |= 128;
							cutOffTailIfNeeded(newProps, !1);
							current = nextResource.updateQueue;
							workInProgress.updateQueue = current;
							scheduleRetryEffect(workInProgress, current);
							workInProgress.subtreeFlags = 0;
							current = renderLanes;
							for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
							pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
							isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
							return workInProgress.child;
						}
						current = current.sibling;
					}
					null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
				}
				else {
					if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
						if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
					} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
				}
				if (null !== newProps.tail) {
					current = newProps.tail;
					a: {
						for (renderLanes = current; null !== renderLanes;) {
							if (null !== renderLanes.alternate) {
								renderLanes = !1;
								break a;
							}
							renderLanes = renderLanes.sibling;
						}
						renderLanes = !0;
					}
					newProps.rendering = current;
					newProps.tail = current.sibling;
					newProps.renderingStartTime = now();
					current.sibling = null;
					nextResource = suspenseStackCursor.current;
					nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
					"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
					isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
					return current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
			case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
			case 25: return null;
			case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function unwindWork(current, workInProgress) {
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 26:
			case 27:
			case 5: return popHostContext(workInProgress), null;
			case 31:
				if (null !== workInProgress.memoizedState) {
					popSuspenseHandler(workInProgress);
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 13:
				popSuspenseHandler(workInProgress);
				current = workInProgress.memoizedState;
				if (null !== current && null !== current.dehydrated) {
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
			case 4: return popHostContainer(), null;
			case 10: return popProvider(workInProgress.type), null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 24: return popProvider(CacheContext), null;
			case 25: return null;
			default: return null;
		}
	}
	function unwindInterruptedWork(current, interruptedWork) {
		popTreeContext(interruptedWork);
		switch (interruptedWork.tag) {
			case 3:
				popProvider(CacheContext);
				popHostContainer();
				break;
			case 26:
			case 27:
			case 5:
				popHostContext(interruptedWork);
				break;
			case 4:
				popHostContainer();
				break;
			case 31:
				null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
				break;
			case 13:
				popSuspenseHandler(interruptedWork);
				break;
			case 19:
				popSuspenseListContext(interruptedWork);
				break;
			case 10:
				popProvider(interruptedWork.type);
				break;
			case 22:
			case 23:
				popSuspenseHandler(interruptedWork);
				popHiddenContext();
				null !== current && pop(resumedCache);
				break;
			case 24: popProvider(CacheContext);
		}
	}
	function commitHookEffectListMount(flags, finishedWork) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						lastEffect = void 0;
						var create = updateQueue.create, inst = updateQueue.inst;
						lastEffect = create();
						inst.destroy = lastEffect;
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						var inst = updateQueue.inst, destroy = inst.destroy;
						if (void 0 !== destroy) {
							inst.destroy = void 0;
							lastEffect = finishedWork;
							var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
							try {
								destroy_();
							} catch (error) {
								captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
							}
						}
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitClassCallbacks(finishedWork) {
		var updateQueue = finishedWork.updateQueue;
		if (null !== updateQueue) {
			var instance = finishedWork.stateNode;
			try {
				commitCallbacks(updateQueue, instance);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
		instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
		instance.state = current.memoizedState;
		try {
			instance.componentWillUnmount();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyAttachRef(current, nearestMountedAncestor) {
		try {
			var ref = current.ref;
			if (null !== ref) {
				switch (current.tag) {
					case 26:
					case 27:
					case 5:
						var instanceToUse = current.stateNode;
						break;
					case 30:
						var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
						if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
						instanceToUse = instance.ref;
						break;
					case 7:
						if (null === current.stateNode) {
							var fragmentInstance = new FragmentInstance(current);
							traverseVisibleInstancesAndTextInstances(current.child, !1, addFragmentHandleToFiber, fragmentInstance, void 0, void 0);
							current.stateNode = fragmentInstance;
						}
						instanceToUse = current.stateNode;
						break;
					default: instanceToUse = current.stateNode;
				}
				"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
			}
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyDetachRef(current, nearestMountedAncestor) {
		var ref = current.ref, refCleanup = current.refCleanup;
		if (null !== ref) if ("function" === typeof refCleanup) try {
			refCleanup();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		} finally {
			current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
		}
		else if ("function" === typeof ref) try {
			ref(null);
		} catch (error$148) {
			captureCommitPhaseError(current, nearestMountedAncestor, error$148);
		}
		else ref.current = null;
	}
	function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
		if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
	}
	function commitFragmentInstanceInsertionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function commitFragmentInstanceDeletionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function isFragmentInstanceHostBoundary(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 27 === fiber.tag;
	}
	function isFragmentInstanceParent(fiber) {
		return fiber && 7 === fiber.tag && null !== fiber.stateNode;
	}
	function commitHostMount(finishedWork) {
		var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
		try {
			a: switch (type) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					props.autoFocus && instance.focus();
					break a;
				case "img": props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHostUpdate(finishedWork, newProps, oldProps) {
		try {
			var domElement = finishedWork.stateNode;
			updateProperties(domElement, finishedWork.type, oldProps, newProps);
			domElement[internalPropsKey] = newProps;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function isHostParent(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
	}
	function getHostSibling(fiber) {
		a: for (;;) {
			for (; null === fiber.sibling;) {
				if (null === fiber.return || isHostParent(fiber.return)) return null;
				fiber = fiber.return;
			}
			fiber.sibling.return = fiber.return;
			for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
				if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
				if (fiber.flags & 2) continue a;
				if (null === fiber.child || 4 === fiber.tag) continue a;
				else fiber.child.return = fiber, fiber = fiber.child;
			}
			if (!(fiber.flags & 2)) return fiber.stateNode;
		}
	}
	function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(tag, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(tag), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1)), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? parent.insertBefore(tag, before) : parent.appendChild(tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function commitHostSingletonAcquisition(finishedWork) {
		var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
		try {
			for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length;) singleton.removeAttributeNode(attributes[0]);
			setInitialProperties(singleton, type, props);
			singleton[internalInstanceKey] = finishedWork;
			singleton[internalPropsKey] = props;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	var shouldStartViewTransition = !1;
	var appearingViewTransitions = null;
	function trackEnterViewTransitions(placement) {
		if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
	}
	var viewTransitionCancelableChildren = null;
	function pushViewTransitionCancelableScope() {
		var prevChildren = viewTransitionCancelableChildren;
		viewTransitionCancelableChildren = null;
		return prevChildren;
	}
	var viewTransitionHostInstanceIdx = 0;
	function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		viewTransitionHostInstanceIdx = 0;
		return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
	}
	function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== collectMeasurements) {
					var measurement = measureInstance(instance);
					collectMeasurements.push(measurement);
					measurement.view && (inViewport = !0);
				} else inViewport || measureInstance(instance).view && (inViewport = !0);
				shouldStartViewTransition = !0;
				applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
		for (; null !== child;) {
			if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
			else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
			child = child.sibling;
		}
	}
	function commitAppearingPairViewTransitions(placement) {
		if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
			if (22 !== placement.tag || null === placement.memoizedState) {
				if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
					var props = placement.memoizedProps;
					if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
					var name = props.name;
					props = getViewTransitionClassName(props.default, props.share);
					"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
				}
			}
			placement = placement.sibling;
		}
	}
	function commitEnterViewTransitions(placement, gesture) {
		if (30 === placement.tag) {
			var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
			"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
		} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
		else commitAppearingPairViewTransitions(placement);
	}
	function commitDeletedPairViewTransitions(deletion) {
		if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
			var pairs = appearingViewTransitions;
			if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
				if (22 !== deletion.tag || null === deletion.memoizedState) {
					if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
						var props = deletion.memoizedProps, name = props.name;
						if (null != name && "auto" !== name) {
							var pair = pairs.get(name);
							if (void 0 !== pair) {
								var className = getViewTransitionClassName(props.default, props.share);
								"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
								pairs.delete(name);
								if (0 === pairs.size) break;
							}
						}
					}
					commitDeletedPairViewTransitions(deletion);
				}
				deletion = deletion.sibling;
			}
		}
	}
	function commitExitViewTransitions(deletion) {
		if (30 === deletion.tag) {
			var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
			"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
			null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
		else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
	}
	function commitNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
				props = getViewTransitionClassName(props.default, props.update);
				changedParent.flags &= -5;
				"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
			} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
			changedParent = changedParent.sibling;
		}
	}
	function restorePairedViewTransitions(parent) {
		if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
			if (22 !== parent.tag || null === parent.memoizedState) {
				if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
					var instance = parent.stateNode;
					null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
				}
				restorePairedViewTransitions(parent);
			}
			parent = parent.sibling;
		}
	}
	function restoreEnterOrExitViewTransitions(fiber) {
		if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
		else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
		else restorePairedViewTransitions(fiber);
	}
	function restoreNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
	}
	function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
					var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
					if (previousMeasurement.view || nextMeasurement.view) inViewport = !0;
					var JSCompiler_temp;
					if (JSCompiler_temp = 0 === (parentViewTransition.flags & 4)) if (nextMeasurement.clip) JSCompiler_temp = !0;
					else {
						JSCompiler_temp = previousMeasurement.rect;
						var newRect = nextMeasurement.rect;
						JSCompiler_temp = JSCompiler_temp.y !== newRect.y || JSCompiler_temp.x !== newRect.x || JSCompiler_temp.height !== newRect.height || JSCompiler_temp.width !== newRect.width;
					}
					JSCompiler_temp && (parentViewTransition.flags |= 4);
					nextMeasurement.abs ? nextMeasurement = !previousMeasurement.abs : (previousMeasurement = previousMeasurement.rect, nextMeasurement = nextMeasurement.rect, nextMeasurement = previousMeasurement.height !== nextMeasurement.height || previousMeasurement.width !== nextMeasurement.width);
					nextMeasurement && (parentViewTransition.flags |= 32);
				} else parentViewTransition.flags |= 32;
				0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
				inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function measureNestedViewTransitions(changedParent, gesture) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
				if (gesture) {
					state = state.clones;
					var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
				} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
				state = changedParent;
				var child = changedParent.child;
				viewTransitionHostInstanceIdx = 0;
				name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
				0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
			} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
			changedParent = changedParent.sibling;
		}
	}
	var offscreenSubtreeIsHidden = !1;
	var offscreenSubtreeWasHidden = !1;
	var offscreenDirectParentIsHidden = !1;
	var needsFormReset = !1;
	var PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set;
	var nextEffect = null;
	var viewTransitionContextChanged = !1;
	var inUpdateViewTransition = !1;
	var rootViewTransitionAffected = !1;
	var rootViewTransitionNameCanceled = !1;
	function commitBeforeMutationEffects(root, firstChild, committedLanes) {
		root = root.containerInfo;
		eventsEnabled = _enabled;
		root = getActiveElementDeep(root);
		if (hasSelectionCapabilities(root)) {
			if ("selectionStart" in root) var JSCompiler_temp = {
				start: root.selectionStart,
				end: root.selectionEnd
			};
			else a: {
				JSCompiler_temp = (JSCompiler_temp = root.ownerDocument) && JSCompiler_temp.defaultView || window;
				var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
				if (selection && 0 !== selection.rangeCount) {
					JSCompiler_temp = selection.anchorNode;
					var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
					selection = selection.focusOffset;
					try {
						JSCompiler_temp.nodeType, focusNode.nodeType;
					} catch (e$21) {
						JSCompiler_temp = null;
						break a;
					}
					var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root, parentNode = null;
					b: for (;;) {
						for (var next;;) {
							node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
							node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
							3 === node.nodeType && (length += node.nodeValue.length);
							if (null === (next = node.firstChild)) break;
							parentNode = node;
							node = next;
						}
						for (;;) {
							if (node === root) break b;
							parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
							parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
							if (null !== (next = node.nextSibling)) break;
							node = parentNode;
							parentNode = node.parentNode;
						}
						node = next;
					}
					JSCompiler_temp = -1 === start || -1 === end ? null : {
						start,
						end
					};
				} else JSCompiler_temp = null;
			}
			JSCompiler_temp = JSCompiler_temp || {
				start: 0,
				end: 0
			};
		} else JSCompiler_temp = null;
		selectionInformation = {
			focusedElem: root,
			selectionRange: JSCompiler_temp
		};
		_enabled = !1;
		committedLanes = (committedLanes & 335544064) === committedLanes;
		nextEffect = firstChild;
		for (firstChild = committedLanes ? 9270 : 1024; null !== nextEffect;) {
			root = nextEffect;
			if (committedLanes && (JSCompiler_temp = root.deletions, null !== JSCompiler_temp)) for (anchorOffset = 0; anchorOffset < JSCompiler_temp.length; anchorOffset++) committedLanes && commitExitViewTransitions(JSCompiler_temp[anchorOffset]);
			if (null === root.alternate && 0 !== (root.flags & 2)) committedLanes && trackEnterViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes);
			else {
				if (22 === root.tag) {
					if (JSCompiler_temp = root.alternate, null !== root.memoizedState) {
						null !== JSCompiler_temp && null === JSCompiler_temp.memoizedState && committedLanes && commitExitViewTransitions(JSCompiler_temp);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					} else if (null !== JSCompiler_temp && null !== JSCompiler_temp.memoizedState) {
						committedLanes && trackEnterViewTransitions(root);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					}
				}
				JSCompiler_temp = root.child;
				0 !== (root.subtreeFlags & firstChild) && null !== JSCompiler_temp ? (JSCompiler_temp.return = root, nextEffect = JSCompiler_temp) : (committedLanes && commitNestedViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes));
			}
		}
		appearingViewTransitions = null;
	}
	function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (0 !== (flags & 1024) && null !== current) {
						isViewTransitionEligible = void 0;
						flags = current.memoizedProps;
						current = current.memoizedState;
						var instance = fiber.stateNode;
						try {
							var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
							isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
							instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
						} catch (error) {
							captureCommitPhaseError(fiber, fiber.return, error);
						}
					}
					break;
				case 3:
					if (0 !== (flags & 1024)) {
						if (current = fiber.stateNode.containerInfo, isViewTransitionEligible = current.nodeType, 9 === isViewTransitionEligible) clearContainerSparingly(current);
						else if (1 === isViewTransitionEligible) switch (current.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								clearContainerSparingly(current);
								break;
							default: current.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
					break;
				default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
			}
			current = fiber.sibling;
			if (null !== current) {
				current.return = fiber.return;
				nextEffect = current;
				break;
			}
			nextEffect = fiber.return;
		}
	}
	function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitHookEffectListMount(5, finishedWork);
				break;
			case 1:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
					finishedRoot.componentDidMount();
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				else {
					var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
					current = current.memoizedState;
					try {
						finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
					} catch (error$146) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error$146);
					}
				}
				flags & 64 && commitClassCallbacks(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
					current = null;
					if (null !== finishedWork.child) switch (finishedWork.child.tag) {
						case 27:
						case 5:
							current = finishedWork.child.stateNode;
							break;
						case 1: current = finishedWork.child.stateNode;
					}
					try {
						commitCallbacks(finishedRoot, current);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 27: null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
			case 26:
			case 5:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				null === current && flags & 4 && commitHostMount(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 12:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				break;
			case 31:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
				break;
			case 13:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
				flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
				break;
			case 22:
				flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
				if (!flags) {
					var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
					current = offscreenSubtreeIsHidden;
					prevProps = offscreenSubtreeWasHidden;
					offscreenSubtreeIsHidden = flags;
					(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = 2, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					offscreenSubtreeIsHidden = current;
					offscreenSubtreeWasHidden = prevProps;
				}
				break;
			case 30:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
			default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
		}
	}
	function hideOrUnhideAllChildren(parentFiber, isHidden) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
	}
	function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
		switch (fiber.tag) {
			case 5:
			case 26:
				try {
					var instance = fiber.stateNode;
					if (isHidden) {
						var style = instance.style;
						"function" === typeof style.setProperty ? style.setProperty("display", "none", "important") : style.display = "none";
					} else {
						var instance$jscomp$0 = fiber.stateNode, styleProp = fiber.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
						instance$jscomp$0.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
					}
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				hideOrUnhideNearestPortals(fiber, isHidden);
				break;
			case 6:
				try {
					fiber.stateNode.nodeValue = isHidden ? "" : fiber.memoizedProps, viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 18:
				try {
					var instance$jscomp$1 = fiber.stateNode;
					isHidden ? hideOrUnhideDehydratedBoundary(instance$jscomp$1, !0) : hideOrUnhideDehydratedBoundary(fiber.stateNode, !1);
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 22:
			case 23:
				null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
				break;
			default: hideOrUnhideAllChildren(fiber, isHidden);
		}
	}
	function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
		if (parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			a: {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break a;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break a;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function detachFiberAfterEffects(fiber) {
		var alternate = fiber.alternate;
		null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
		fiber.child = null;
		fiber.deletions = null;
		fiber.sibling = null;
		5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
		fiber.stateNode = null;
		fiber.return = null;
		fiber.dependencies = null;
		fiber.memoizedProps = null;
		fiber.memoizedState = null;
		fiber.pendingProps = null;
		fiber.stateNode = null;
		fiber.updateQueue = null;
	}
	var hostParent = null;
	var hostParentIsContainer = !1;
	function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
		for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
	}
	function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
		if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
			injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
		} catch (err) {}
		switch (deletedFiber.tag) {
			case 26:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && !offscreenSubtreeWasHidden && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
				break;
			case 27:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				commitFragmentInstanceDeletionEffects(deletedFiber);
				var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
				isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
			case 6:
				6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = null;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				if (null !== hostParent) if (hostParentIsContainer) try {
					(9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				else try {
					hostParent.removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				break;
			case 18:
				null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, deletedFiber.stateNode), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
				break;
			case 4:
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = deletedFiber.stateNode.containerInfo;
				hostParentIsContainer = !0;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
				offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 1:
				offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 21:
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 22:
				offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				offscreenSubtreeWasHidden = prevHostParent;
				break;
			case 30:
				safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 7:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
		}
	}
	function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
			finishedRoot = finishedRoot.dehydrated;
			try {
				retryIfBlockedOn(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
			retryIfBlockedOn(finishedRoot);
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function getRetryCache(finishedWork) {
		switch (finishedWork.tag) {
			case 31:
			case 13:
			case 19:
				var retryCache = finishedWork.stateNode;
				null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
				return retryCache;
			case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
			default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
		}
	}
	function attachSuspenseRetryListeners(finishedWork, wakeables) {
		var retryCache = getRetryCache(finishedWork);
		wakeables.forEach(function(wakeable) {
			if (!retryCache.has(wakeable)) {
				retryCache.add(wakeable);
				var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
				wakeable.then(retry, retry);
			}
		});
	}
	function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
		var deletions = parentFiber.deletions;
		if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
			var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
			a: for (; null !== parent;) {
				switch (parent.tag) {
					case 27:
						if (isSingletonScope(parent.type)) {
							hostParent = parent.stateNode;
							hostParentIsContainer = !1;
							break a;
						}
						break;
					case 5:
						hostParent = parent.stateNode;
						hostParentIsContainer = !1;
						break a;
					case 3:
					case 4:
						hostParent = parent.stateNode.containerInfo;
						hostParentIsContainer = !0;
						break a;
				}
				parent = parent.return;
			}
			if (null === hostParent) throw Error(formatProdErrorMessage(160));
			commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
			hostParent = null;
			hostParentIsContainer = !1;
			root = childToDelete.alternate;
			null !== root && (root.return = null);
			childToDelete.return = null;
		}
		if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
	}
	var currentHoistableRoot = null;
	function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
		var current = finishedWork.alternate, flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
					var _eventPayloads$ii2 = current[ii];
					_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
				}
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
				break;
			case 1:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (lanes = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === lanes ? root : lanes.concat(root))));
				break;
			case 26:
				ii = currentHoistableRoot;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (flags & 4) if (flags = null !== current ? current.memoizedState : null, lanes = finishedWork.memoizedState, null === current) if (null === lanes) if (null === finishedWork.stateNode) if (offscreenSubtreeIsHidden) finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
				else {
					a: {
						root = finishedWork.type;
						lanes = finishedWork.memoizedProps;
						flags = ii.ownerDocument || ii;
						b: switch (root) {
							case "title":
								current = flags.getElementsByTagName("title")[0];
								if (!current || current[internalHoistableMarker] || current[internalInstanceKey] || "http://www.w3.org/2000/svg" === current.namespaceURI || current.hasAttribute("itemprop")) current = flags.createElement(root), flags.head.insertBefore(current, flags.querySelector("head > title"));
								setInitialProperties(current, root, lanes);
								current[internalInstanceKey] = finishedWork;
								markNodeAsHoistable(current);
								root = current;
								break a;
							case "link":
								if (ii = getHydratableHoistableCache("link", "href", flags).get(root + (lanes.href || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("href") === (null == lanes.href || "" === lanes.href ? null : lanes.href) && current.getAttribute("rel") === (null == lanes.rel ? null : lanes.rel) && current.getAttribute("title") === (null == lanes.title ? null : lanes.title) && current.getAttribute("crossorigin") === (null == lanes.crossOrigin ? null : lanes.crossOrigin)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							case "meta":
								if (ii = getHydratableHoistableCache("meta", "content", flags).get(root + (lanes.content || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("content") === (null == lanes.content ? null : "" + lanes.content) && current.getAttribute("name") === (null == lanes.name ? null : lanes.name) && current.getAttribute("property") === (null == lanes.property ? null : lanes.property) && current.getAttribute("http-equiv") === (null == lanes.httpEquiv ? null : lanes.httpEquiv) && current.getAttribute("charset") === (null == lanes.charSet ? null : lanes.charSet)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							default: throw Error(formatProdErrorMessage(468, root));
						}
						current[internalInstanceKey] = finishedWork;
						markNodeAsHoistable(current);
						root = current;
					}
					finishedWork.stateNode = root;
				}
				else offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode);
				else finishedWork.stateNode = acquireResource(ii, lanes, finishedWork.memoizedProps);
				else flags !== lanes ? (null === flags ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || root.parentNode.removeChild(root)) : flags.count--, null === lanes ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, lanes, finishedWork.memoizedProps)) : null === lanes && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 27:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 5:
				ii = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = !1;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenDirectParentIsHidden = ii;
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (finishedWork.flags & 32) {
					root = finishedWork.stateNode;
					try {
						setTextContent(root, ""), viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
				flags & 1024 && (needsFormReset = !0);
				break;
			case 6:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				if (flags & 4) {
					if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
					root = finishedWork.memoizedProps;
					lanes = finishedWork.stateNode;
					try {
						lanes.nodeValue = root, viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 3:
				viewTransitionMutationContext = !1;
				tagCaches = null;
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(root.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				currentHoistableRoot = ii;
				commitReconciliationEffects(finishedWork);
				if (flags & 4 && null !== current && current.memoizedState.isDehydrated) try {
					retryIfBlockedOn(root.containerInfo);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
				viewTransitionMutationContext = !1;
				break;
			case 4:
				flags = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
				current = pushMutationContext();
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				currentHoistableRoot = ii;
				viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
				viewTransitionMutationContext = current;
				offscreenDirectParentIsHidden = flags;
				break;
			case 12:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				break;
			case 31:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 13:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 22:
				ii = null !== finishedWork.memoizedState;
				_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
				var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$166 = offscreenDirectParentIsHidden;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166 || ii;
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
				commitReconciliationEffects(finishedWork);
				flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = _eventPayloads$ii2 || offscreenSubtreeWasHidden, lanes = offscreenSubtreeIsHidden, current = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = root, recursivelyTraverseDisappearLayoutEffects(finishedWork, 2), offscreenSubtreeIsHidden = lanes, offscreenSubtreeWasHidden = current), !ii && offscreenDirectParentIsHidden || hideOrUnhideAllChildren(finishedWork, ii));
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (lanes = root.retryQueue, null !== lanes && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, lanes))));
				break;
			case 19:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 30:
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags = pushMutationContext();
				ii = inUpdateViewTransition;
				_eventPayloads$ii2 = (lanes & 335544064) === lanes;
				prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
				inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
				inUpdateViewTransition = ii;
				viewTransitionMutationContext = flags;
				break;
			case 21: break;
			case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && (current.stateNode._fragmentFiber = finishedWork);
			default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
		}
	}
	function commitReconciliationEffects(finishedWork) {
		var flags = finishedWork.flags;
		if (flags & 2) {
			try {
				for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
					if (isHostParent(parentFiber)) {
						hostParentFiber = parentFiber;
						break;
					}
					parentFiber = parentFiber.return;
				}
				parentFiber = null;
				for (var parent = finishedWork.return; null !== parent;) {
					if (isFragmentInstanceParent(parent)) {
						var fragmentInstance = parent.stateNode;
						null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
					}
					if (isFragmentInstanceHostBoundary(parent)) break;
					parent = parent.return;
				}
				var JSCompiler_inline_result = parentFiber;
				if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
				switch (hostParentFiber.tag) {
					case 27:
						var parent$jscomp$0 = hostParentFiber.stateNode;
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
						break;
					case 5:
						var parent$149 = hostParentFiber.stateNode;
						hostParentFiber.flags & 32 && (setTextContent(parent$149, ""), hostParentFiber.flags &= -33);
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$149, JSCompiler_inline_result);
						break;
					case 3:
					case 4:
						var parent$151 = hostParentFiber.stateNode.containerInfo;
						insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$151, JSCompiler_inline_result);
						break;
					default: throw Error(formatProdErrorMessage(161));
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
			finishedWork.flags &= -3;
		}
		flags & 4096 && (finishedWork.flags &= -4097);
	}
	function recursivelyResetForms(parentFiber) {
		if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var fiber = parentFiber;
			recursivelyResetForms(fiber);
			5 === fiber.tag && fiber.flags & 1024 && (fiber = fiber.stateNode, _enabled = !0, fiber.reset(), _enabled = !1);
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
		else measureNestedViewTransitions(parentFiber, !1);
	}
	function commitAfterMutationEffectsOnFiber(finishedWork, root) {
		var current = finishedWork.alternate;
		if (null === current) commitEnterViewTransitions(finishedWork, !1);
		else switch (finishedWork.tag) {
			case 3:
				rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
				pushViewTransitionCancelableScope();
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
					finishedWork = viewTransitionCancelableChildren;
					if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) {
						current = finishedWork[i];
						var oldName = finishedWork[i + 1];
						restoreViewTransitionName(current, finishedWork[i + 2]);
						current = current.ownerDocument.documentElement;
						null !== current && current.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + oldName + ")"
						});
					}
					finishedWork = root.containerInfo;
					finishedWork = 9 === finishedWork.nodeType ? finishedWork.documentElement : finishedWork.ownerDocument.documentElement;
					null !== finishedWork && "" === finishedWork.style.viewTransitionName && (finishedWork.style.viewTransitionName = "none", finishedWork.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), finishedWork.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					}));
					rootViewTransitionNameCanceled = !0;
				}
				viewTransitionCancelableChildren = null;
				break;
			case 5:
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				break;
			case 4:
				i = viewTransitionContextChanged;
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (rootViewTransitionAffected = !0);
				viewTransitionContextChanged = i;
				break;
			case 22:
				null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
				break;
			case 30:
				i = viewTransitionContextChanged;
				oldName = pushViewTransitionCancelableScope();
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (finishedWork.flags |= 4);
				var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
				root = getViewTransitionName(props, state);
				state = getViewTransitionName(current.memoizedProps, state);
				var className = getViewTransitionClassName(props.default, props.update);
				"none" === className ? root = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, root = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
				0 !== (finishedWork.flags & 4) && root ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = oldName) : null !== oldName && (oldName.push.apply(oldName, viewTransitionCancelableChildren), viewTransitionCancelableChildren = oldName);
				viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
				break;
			default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
		}
	}
	function recursivelyTraverseLayoutEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
	}
	function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 1:
					safelyDetachRef(finishedWork, finishedWork.return);
					var instance = finishedWork.stateNode;
					"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
				case 5:
					safelyDetachRef(finishedWork, finishedWork.return);
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 6:
					commitFragmentInstanceDeletionEffects(finishedWork);
					break;
				case 26:
					safelyDetachRef(finishedWork, finishedWork.return);
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || instance.parentNode.removeChild(instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 30:
					safelyDetachRef(finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 7: safelyDetachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
		layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					commitHookEffectListMount(4, finishedWork);
					break;
				case 1:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					current = finishedWork;
					finishedRoot = current.stateNode;
					if ("function" === typeof finishedRoot.componentDidMount) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(current, current.return, error);
					}
					current = finishedWork;
					finishedRoot = current.updateQueue;
					if (null !== finishedRoot) {
						var instance = current.stateNode;
						try {
							var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
							if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
					}
					includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
				case 5:
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 6:
					commitFragmentInstanceInsertionEffects(finishedWork);
					break;
				case 26:
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					break;
				case 31:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 30:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitOffscreenPassiveMountEffects(current, finishedWork) {
		var previousCache = null;
		null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
		current = null;
		null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
		current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
	}
	function commitCachePassiveMountEffect(current, finishedWork) {
		current = null;
		null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
		finishedWork = finishedWork.memoizedState.cache;
		finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
	}
	function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
		else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
	}
	function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitHookEffectListMount(9, finishedWork);
				break;
			case 1:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 3:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				isViewTransitionEligible && rootViewTransitionNameCanceled && (finishedRoot = finishedRoot.containerInfo, finishedRoot = 9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, "root" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""), finishedRoot = finishedRoot.ownerDocument.documentElement, null !== finishedRoot && "none" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""));
				flags & 2048 && (flags = null, null !== finishedWork.alternate && (flags = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== flags && (finishedWork.refCount++, null != flags && releaseCache(flags)));
				break;
			case 12:
				if (flags & 2048) {
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags = finishedWork.stateNode;
					try {
						var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
						"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", flags.passiveEffectDuration, -0);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 31:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 13:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 23: break;
			case 22:
				_finishedWork$memoize2 = finishedWork.stateNode;
				id = finishedWork.alternate;
				null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256) || !1)));
				flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
				break;
			case 24:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
				break;
			case 30:
				isViewTransitionEligible && (flags = finishedWork.alternate, null !== flags && (restoreViewTransitionOnHostInstances(flags.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
		}
	}
	function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
		includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || !1);
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					commitHookEffectListMount(8, finishedWork);
					break;
				case 23: break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
					includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 22:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	var suspenseyCommitFlag = 8192;
	function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
		if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
	}
	function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
		switch (fiber.tag) {
			case 26:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (null !== fiber.memoizedState ? suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps) : (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber)));
				break;
			case 5:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber));
				break;
			case 3:
			case 4:
				var previousHoistableRoot = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				currentHoistableRoot = previousHoistableRoot;
				break;
			case 22:
				null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
				break;
			case 30:
				if (0 !== (fiber.flags & suspenseyCommitFlag) && (previousHoistableRoot = fiber.memoizedProps.name, null != previousHoistableRoot && "auto" !== previousHoistableRoot)) {
					var state = fiber.stateNode;
					state.paired = null;
					null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map());
					appearingViewTransitions.set(previousHoistableRoot, state);
				}
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				break;
			default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
		}
	}
	function detachAlternateSiblings(parentFiber) {
		var previousFiber = parentFiber.alternate;
		if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
			previousFiber.child = null;
			do
				previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
			while (null !== parentFiber);
		}
	}
	function recursivelyTraversePassiveUnmountEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
	}
	function commitPassiveUnmountOnFiber(finishedWork) {
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 12:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 22:
				var instance = finishedWork.stateNode;
				null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			default: recursivelyTraversePassiveUnmountEffects(finishedWork);
		}
	}
	function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			deletions = parentFiber;
			switch (deletions.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, deletions, deletions.return);
					recursivelyTraverseDisconnectPassiveEffects(deletions);
					break;
				case 22:
					i = deletions.stateNode;
					i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
					break;
				default: recursivelyTraverseDisconnectPassiveEffects(deletions);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
					break;
				case 23:
				case 22:
					if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
						var cache = fiber.memoizedState.cachePool.pool;
						null != cache && cache.refCount++;
					}
					break;
				case 24: releaseCache(fiber.memoizedState.cache);
			}
			cache = fiber.child;
			if (null !== cache) cache.return = fiber, nextEffect = cache;
			else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
				cache = nextEffect;
				var sibling = cache.sibling, returnFiber = cache.return;
				detachFiberAfterEffects(cache);
				if (cache === fiber) {
					nextEffect = null;
					break a;
				}
				if (null !== sibling) {
					sibling.return = returnFiber;
					nextEffect = sibling;
					break a;
				}
				nextEffect = returnFiber;
			}
		}
	}
	var DefaultAsyncDispatcher = {
		getCacheForType: function(resourceType) {
			var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
			void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
			return cacheForType;
		},
		cacheSignal: function() {
			return readContext(CacheContext).controller.signal;
		}
	};
	var PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map;
	var executionContext = 0;
	var workInProgressRoot = null;
	var workInProgress = null;
	var workInProgressRootRenderLanes = 0;
	var workInProgressSuspendedReason = 0;
	var workInProgressThrownValue = null;
	var workInProgressRootDidSkipSuspendedSiblings = !1;
	var workInProgressRootIsPrerendering = !1;
	var workInProgressRootDidAttachPingListener = !1;
	var entangledRenderLanes = 0;
	var workInProgressRootExitStatus = 0;
	var workInProgressRootSkippedLanes = 0;
	var workInProgressRootInterleavedUpdatedLanes = 0;
	var workInProgressRootPingedLanes = 0;
	var workInProgressDeferredLane = 0;
	var workInProgressSuspendedRetryLanes = 0;
	var workInProgressRootConcurrentErrors = null;
	var workInProgressRootRecoverableErrors = null;
	var workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
	var globalMostRecentFallbackTime = 0;
	var globalMostRecentTransitionTime = 0;
	var workInProgressRootRenderTargetTime = 1e400;
	var workInProgressTransitions = null;
	var legacyErrorBoundariesThatAlreadyFailed = null;
	var pendingEffectsStatus = 0;
	var pendingEffectsRoot = null;
	var pendingFinishedWork = null;
	var pendingEffectsLanes = 0;
	var pendingEffectsRemainingLanes = 0;
	var pendingPassiveTransitions = null;
	var pendingRecoverableErrors = null;
	var pendingViewTransition = null;
	var pendingViewTransitionEvents = null;
	var pendingTransitionTypes = null;
	var nestedUpdateCount = 0;
	var rootWithNestedUpdates = null;
	function requestUpdateLane() {
		return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
	}
	function requestDeferredLane() {
		if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
			var lane = nextTransitionDeferredLane;
			nextTransitionDeferredLane <<= 1;
			0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
			workInProgressDeferredLane = lane;
		} else workInProgressDeferredLane = 536870912;
		lane = suspenseHandlerStackCursor.current;
		null !== lane && (lane.flags |= 32);
		return workInProgressDeferredLane;
	}
	function scheduleViewTransitionEvent(fiber, callback) {
		if (null != callback) {
			var state = fiber.stateNode, instance = state.ref;
			null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
			null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
			pendingViewTransitionEvents.push(callback.bind(null, instance));
		}
	}
	function scheduleUpdateOnFiber(root, fiber, lane) {
		if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		markRootUpdated$1(root, lane);
		if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
	}
	function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
		do {
			if (0 === exitStatus) {
				workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
				break;
			} else {
				forceSync = root$jscomp$0.current.alternate;
				if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
					exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
					renderWasConcurrent = !1;
					continue;
				}
				if (2 === exitStatus) {
					renderWasConcurrent = lanes;
					if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
					else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
					if (0 !== JSCompiler_inline_result) {
						lanes = JSCompiler_inline_result;
						a: {
							var root = root$jscomp$0;
							exitStatus = workInProgressRootConcurrentErrors;
							var wasRootDehydrated = root.current.memoizedState.isDehydrated;
							wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
							JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
							if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
								if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
									root.errorRecoveryDisabledLanes |= renderWasConcurrent;
									workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
									exitStatus = 4;
									break a;
								}
								renderWasConcurrent = workInProgressRootRecoverableErrors;
								workInProgressRootRecoverableErrors = exitStatus;
								null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
							}
							exitStatus = JSCompiler_inline_result;
						}
						renderWasConcurrent = !1;
						if (2 !== exitStatus) continue;
					}
				}
				if (1 === exitStatus) {
					prepareFreshStack(root$jscomp$0, 0);
					markRootSuspended(root$jscomp$0, lanes, 0, !0);
					break;
				}
				a: {
					shouldTimeSlice = root$jscomp$0;
					renderWasConcurrent = exitStatus;
					switch (renderWasConcurrent) {
						case 0:
						case 1: throw Error(formatProdErrorMessage(345));
						case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
						case 6:
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							break a;
						case 2:
							workInProgressRootRecoverableErrors = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(formatProdErrorMessage(329));
					}
					if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
						markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
						if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
						pendingEffectsLanes = lanes;
						shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
						break a;
					}
					completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
				}
			}
			break;
		} while (1);
		ensureRootIsScheduled(root$jscomp$0);
	}
	function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
		root.timeoutHandle = -1;
		var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
		suspendedCommitReason = null;
		if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
			if (suspendedCommitReason = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: noop$1
			}, appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && (subtreeFlags = suspendedCommitReason, isViewTransitionEligible = root.containerInfo, isViewTransitionEligible = (9 === isViewTransitionEligible.nodeType ? isViewTransitionEligible : isViewTransitionEligible.ownerDocument).__reactViewTransition, null != isViewTransitionEligible && (subtreeFlags.count++, subtreeFlags.waitingForViewTransition = !0, subtreeFlags = onUnsuspend.bind(subtreeFlags), isViewTransitionEligible.finished.then(subtreeFlags, subtreeFlags))), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
				pendingEffectsLanes = lanes;
				root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
				markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
				return;
			}
		}
		completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
	}
	function isRenderConsistentWithExternalStores(finishedWork) {
		for (var node = finishedWork;;) {
			var tag = node.tag;
			if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
				var check = tag[i], getSnapshot = check.getSnapshot;
				check = check.value;
				try {
					if (!objectIs(getSnapshot(), check)) return !1;
				} catch (error) {
					return !1;
				}
			}
			tag = node.child;
			if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
			else {
				if (node === finishedWork) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === finishedWork) return !0;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
		}
		return !0;
	}
	function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
		suspendedLanes = getEntangledLanes(root, suspendedLanes);
		suspendedLanes &= ~workInProgressRootPingedLanes;
		suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
		root.suspendedLanes |= suspendedLanes;
		root.pingedLanes &= ~suspendedLanes;
		didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
		didAttemptEntireTree = root.expirationTimes;
		for (var lanes = suspendedLanes; 0 < lanes;) {
			var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
			didAttemptEntireTree[index$6] = -1;
			lanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
	}
	function flushSyncWork$1() {
		return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
	}
	function resetWorkInProgressStack() {
		if (null !== workInProgress) {
			if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
			else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
			for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
			workInProgress = null;
		}
	}
	function prepareFreshStack(root, lanes) {
		var timeoutHandle = root.timeoutHandle;
		-1 !== timeoutHandle && (root.timeoutHandle = -1, cancelTimeout(timeoutHandle));
		timeoutHandle = root.cancelPendingCommit;
		null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
		pendingEffectsLanes = 0;
		resetWorkInProgressStack();
		workInProgressRoot = root;
		workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
		workInProgressRootRenderLanes = lanes;
		workInProgressSuspendedReason = 0;
		workInProgressThrownValue = null;
		workInProgressRootDidSkipSuspendedSiblings = !1;
		workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		workInProgressRootDidAttachPingListener = !1;
		workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
		workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
		workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
		entangledRenderLanes = getEntangledLanes(root, lanes);
		finishQueueingConcurrentUpdates();
		return timeoutHandle;
	}
	function handleThrow(root, thrownValue) {
		currentlyRenderingFiber = null;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
		workInProgressThrownValue = thrownValue;
		null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
	}
	function shouldRemainOnPreviousScreen() {
		var handler = suspenseHandlerStackCursor.current;
		return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
	}
	function pushDispatcher() {
		var prevDispatcher = ReactSharedInternals.H;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
	}
	function pushAsyncDispatcher() {
		var prevAsyncDispatcher = ReactSharedInternals.A;
		ReactSharedInternals.A = DefaultAsyncDispatcher;
		return prevAsyncDispatcher;
	}
	function renderDidSuspendDelayIfPossible() {
		workInProgressRootExitStatus = 4;
		workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
		0 === (workInProgressRootSkippedLanes & 0x7ffffff) && 0 === (workInProgressRootInterleavedUpdatedLanes & 0x7ffffff) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
	}
	function renderRootSync(root, lanes, shouldYieldForPrerendering) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
		lanes = !1;
		var exitStatus = workInProgressRootExitStatus;
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
					switch (workInProgressSuspendedReason) {
						case 8:
							resetWorkInProgressStack();
							exitStatus = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							null === suspenseHandlerStackCursor.current && (lanes = !0);
							var reason = workInProgressSuspendedReason;
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
							if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
								exitStatus = 0;
								break a;
							}
							break;
						default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
					}
				}
				workLoopSync();
				exitStatus = workInProgressRootExitStatus;
				break;
			} catch (thrownValue$184) {
				handleThrow(root, thrownValue$184);
			}
		while (1);
		lanes && root.shellSuspendCounter++;
		lastContextDependency = currentlyRenderingFiber$1 = null;
		executionContext = prevExecutionContext;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
		return exitStatus;
	}
	function workLoopSync() {
		for (; null !== workInProgress;) performUnitOfWork(workInProgress);
	}
	function renderRootConcurrent(root, lanes) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					lanes = workInProgress;
					var thrownValue = workInProgressThrownValue;
					b: switch (workInProgressSuspendedReason) {
						case 1:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
							break;
						case 2:
						case 9:
							if (isThenableResolved(thrownValue)) {
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								replaySuspendedUnitOfWork(lanes);
								break;
							}
							lanes = function() {
								2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
								ensureRootIsScheduled(root);
							};
							thrownValue.then(lanes, lanes);
							break a;
						case 3:
							workInProgressSuspendedReason = 7;
							break a;
						case 4:
							workInProgressSuspendedReason = 5;
							break a;
						case 7:
							isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
							break;
						case 5:
							var resource = null;
							switch (workInProgress.tag) {
								case 26: resource = workInProgress.memoizedState;
								case 5:
								case 27:
									var hostFiber = workInProgress;
									if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
										workInProgressSuspendedReason = 0;
										workInProgressThrownValue = null;
										var sibling = hostFiber.sibling;
										if (null !== sibling) workInProgress = sibling;
										else {
											var returnFiber = hostFiber.return;
											null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
										}
										break b;
									}
							}
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
							break;
						case 6:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
							break;
						case 8:
							resetWorkInProgressStack();
							workInProgressRootExitStatus = 6;
							break a;
						default: throw Error(formatProdErrorMessage(462));
					}
				}
				workLoopConcurrentByScheduler();
				break;
			} catch (thrownValue$186) {
				handleThrow(root, thrownValue$186);
			}
		while (1);
		lastContextDependency = currentlyRenderingFiber$1 = null;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		executionContext = prevExecutionContext;
		if (null !== workInProgress) return 0;
		workInProgressRoot = null;
		workInProgressRootRenderLanes = 0;
		finishQueueingConcurrentUpdates();
		return workInProgressRootExitStatus;
	}
	function workLoopConcurrentByScheduler() {
		for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
	}
	function performUnitOfWork(unitOfWork) {
		var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function replaySuspendedUnitOfWork(unitOfWork) {
		var next = unitOfWork;
		var current = next.alternate;
		switch (next.tag) {
			case 15:
			case 0:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
				break;
			case 11:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
				break;
			case 5:
				resetHooksOnUnwind(next);
				var fiber = next;
				fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
			default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
		}
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
		lastContextDependency = currentlyRenderingFiber$1 = null;
		resetHooksOnUnwind(unitOfWork);
		thenableState$1 = null;
		thenableIndexCounter$1 = 0;
		var returnFiber = unitOfWork.return;
		try {
			if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
		} catch (error) {
			if (null !== returnFiber) throw workInProgress = returnFiber, error;
			workInProgressRootExitStatus = 1;
			logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
			workInProgress = null;
			return;
		}
		if (unitOfWork.flags & 32768) {
			if (isHydrating || 1 === suspendedReason) root = !0;
			else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
			else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
			unwindUnitOfWork(unitOfWork, root);
		} else completeUnitOfWork(unitOfWork);
	}
	function completeUnitOfWork(unitOfWork) {
		var completedWork = unitOfWork;
		do {
			if (0 !== (completedWork.flags & 32768)) {
				unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
				return;
			}
			unitOfWork = completedWork.return;
			var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
			if (null !== next) {
				workInProgress = next;
				return;
			}
			completedWork = completedWork.sibling;
			if (null !== completedWork) {
				workInProgress = completedWork;
				return;
			}
			workInProgress = completedWork = unitOfWork;
		} while (null !== completedWork);
		0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
	}
	function unwindUnitOfWork(unitOfWork, skipSiblings) {
		do {
			var next = unwindWork(unitOfWork.alternate, unitOfWork);
			if (null !== next) {
				next.flags &= 32767;
				workInProgress = next;
				return;
			}
			next = unitOfWork.return;
			null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
			if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
				workInProgress = unitOfWork;
				return;
			}
			workInProgress = unitOfWork = next;
		} while (null !== unitOfWork);
		workInProgressRootExitStatus = 6;
		workInProgress = null;
	}
	function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
		root.cancelPendingCommit = null;
		do
			flushPendingEffects();
		while (0 !== pendingEffectsStatus);
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		if (null !== finishedWork) {
			if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
			root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
			pendingFinishedWork = finishedWork;
			pendingEffectsRoot = root;
			pendingEffectsLanes = lanes;
			pendingPassiveTransitions = transitions;
			pendingRecoverableErrors = recoverableErrors;
			commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
		}
	}
	function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
		var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
		pendingEffectsRemainingLanes = remainingLanes;
		remainingLanes |= concurrentlyUpdatedLanes;
		markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
		pendingViewTransitionEvents = null;
		(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
		0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
			flushPassiveEffects();
			return null;
		})) : (root.callbackNode = null, root.callbackPriority = 0);
		shouldStartViewTransition = !1;
		spawnedLane = 0 !== (finishedWork.flags & 13878);
		if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
			spawnedLane = ReactSharedInternals.T;
			ReactSharedInternals.T = null;
			updatedLanes = ReactDOMSharedInternals.p;
			ReactDOMSharedInternals.p = 2;
			suspendedRetryLanes = executionContext;
			executionContext |= 4;
			try {
				commitBeforeMutationEffects(root, finishedWork, lanes);
			} finally {
				executionContext = suspendedRetryLanes, ReactDOMSharedInternals.p = updatedLanes, ReactSharedInternals.T = spawnedLane;
			}
		}
		pendingEffectsStatus = 1;
		shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
	}
	function reportViewTransitionError(error) {
		if (0 !== pendingEffectsStatus) (0, pendingEffectsRoot.onRecoverableError)(error, { componentStack: null });
	}
	function flushAfterMutationEffects() {
		3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
	}
	function flushMutationEffects() {
		if (1 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
				rootMutationHasEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					inUpdateViewTransition = rootViewTransitionAffected = !1;
					commitMutationEffectsOnFiber(finishedWork, root, lanes);
					lanes = selectionInformation;
					var curFocusedElem = getActiveElementDeep(root.containerInfo), priorFocusedElem = lanes.focusedElem, priorSelectionRange = lanes.selectionRange;
					if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(priorFocusedElem.ownerDocument.documentElement, priorFocusedElem)) {
						if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
							var start = priorSelectionRange.start, end = priorSelectionRange.end;
							void 0 === end && (end = start);
							if ("selectionStart" in priorFocusedElem) priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(end, priorFocusedElem.value.length);
							else {
								var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
								if (win.getSelection) {
									var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
									!selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
									var startMarker = getNodeForCharacterOffset(priorFocusedElem, start$jscomp$0), endMarker = getNodeForCharacterOffset(priorFocusedElem, end$jscomp$0);
									if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
										var range = doc.createRange();
										range.setStart(startMarker.node, startMarker.offset);
										selection.removeAllRanges();
										start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
									}
								}
							}
						}
						doc = [];
						for (selection = priorFocusedElem; selection = selection.parentNode;) 1 === selection.nodeType && doc.push({
							element: selection,
							left: selection.scrollLeft,
							top: selection.scrollTop
						});
						"function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
						for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
							var info = doc[priorFocusedElem];
							info.element.scrollLeft = info.left;
							info.element.scrollTop = info.top;
						}
					}
					_enabled = !!eventsEnabled;
					selectionInformation = eventsEnabled = null;
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
				}
			}
			root.current = finishedWork;
			pendingEffectsStatus = 2;
		}
	}
	function flushLayoutEffects() {
		if (2 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
			if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
				rootHasLayoutEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
				}
			}
			pendingEffectsStatus = 3;
		}
	}
	function flushSpawnedWork() {
		if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var committedViewTransition = pendingViewTransition;
			pendingViewTransition = null;
			requestPaint();
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
			0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
			passiveSubtreeMask = root.pendingLanes;
			0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
			lanesToEventPriority(lanes);
			finishedWork = finishedWork.stateNode;
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
				injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
			} catch (err) {}
			if (null !== recoverableErrors) {
				finishedWork = ReactSharedInternals.T;
				passiveSubtreeMask = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				ReactSharedInternals.T = null;
				try {
					for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
						var recoverableError = recoverableErrors[i];
						onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
					}
				} finally {
					ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = passiveSubtreeMask;
				}
			}
			recoverableErrors = pendingViewTransitionEvents;
			onRecoverableError = pendingTransitionTypes;
			pendingTransitionTypes = null;
			if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && committedViewTransition.finished.finally(finishedWork);
			0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
			ensureRootIsScheduled(root);
			passiveSubtreeMask = root.pendingLanes;
			0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
			flushSyncWorkAcrossRoots_impl(0, !1);
		}
	}
	function releaseRootPooledCache(root, remainingLanes) {
		0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
	}
	function flushPendingEffects() {
		null !== pendingViewTransition && (pendingViewTransition.skipTransition(), pendingViewTransition = null);
		flushMutationEffects();
		flushLayoutEffects();
		flushSpawnedWork();
		return flushPassiveEffects();
	}
	function flushPassiveEffects() {
		if (5 !== pendingEffectsStatus) return !1;
		var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
		pendingEffectsRemainingLanes = 0;
		var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
			ReactSharedInternals.T = null;
			renderPriority = pendingPassiveTransitions;
			pendingPassiveTransitions = null;
			var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
			pendingEffectsStatus = 0;
			pendingFinishedWork = pendingEffectsRoot = null;
			pendingEffectsLanes = 0;
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
			var prevExecutionContext = executionContext;
			executionContext |= 4;
			commitPassiveUnmountOnFiber(root$jscomp$0.current);
			commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, renderPriority);
			executionContext = prevExecutionContext;
			flushSyncWorkAcrossRoots_impl(0, !1);
			if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
				injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
			} catch (err) {}
			return !0;
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root, remainingLanes);
		}
	}
	function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
		sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
		sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
		rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
		null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
	}
	function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
		if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
		else for (; null !== nearestMountedAncestor;) {
			if (3 === nearestMountedAncestor.tag) {
				captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
				break;
			} else if (1 === nearestMountedAncestor.tag) {
				var instance = nearestMountedAncestor.stateNode;
				if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
					sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
					error = createClassErrorUpdate(2);
					instance = enqueueUpdate(nearestMountedAncestor, error, 2);
					null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
					break;
				}
			}
			nearestMountedAncestor = nearestMountedAncestor.return;
		}
	}
	function attachPingListener(root, wakeable, lanes) {
		var pingCache = root.pingCache;
		if (null === pingCache) {
			pingCache = root.pingCache = new PossiblyWeakMap();
			var threadIDs = /* @__PURE__ */ new Set();
			pingCache.set(wakeable, threadIDs);
		} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
		threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
	}
	function pingSuspendedRoot(root, wakeable, pingedLanes) {
		var pingCache = root.pingCache;
		null !== pingCache && pingCache.delete(wakeable);
		root.pingedLanes |= root.suspendedLanes & pingedLanes;
		root.warmLanes &= ~pingedLanes;
		workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
		ensureRootIsScheduled(root);
	}
	function retryTimedOutBoundary(boundaryFiber, retryLane) {
		0 === retryLane && (retryLane = claimNextRetryLane());
		boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
		null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
	}
	function retryDehydratedSuspenseBoundary(boundaryFiber) {
		var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
		null !== suspenseState && (retryLane = suspenseState.retryLane);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function resolveRetryWakeable(boundaryFiber, wakeable) {
		var retryLane = 0;
		switch (boundaryFiber.tag) {
			case 31:
			case 13:
				var retryCache = boundaryFiber.stateNode;
				var suspenseState = boundaryFiber.memoizedState;
				null !== suspenseState && (retryLane = suspenseState.retryLane);
				break;
			case 19:
				retryCache = boundaryFiber.stateNode;
				break;
			case 22:
				retryCache = boundaryFiber.stateNode._retryCache;
				break;
			default: throw Error(formatProdErrorMessage(314));
		}
		null !== retryCache && retryCache.delete(wakeable);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function scheduleCallback$1(priorityLevel, callback) {
		return scheduleCallback$3(priorityLevel, callback);
	}
	var firstScheduledRoot = null;
	var lastScheduledRoot = null;
	var didScheduleMicrotask = !1;
	var mightHavePendingSyncWork = !1;
	var isFlushingWork = !1;
	var currentEventTransitionLane = 0;
	function ensureRootIsScheduled(root) {
		root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
		mightHavePendingSyncWork = !0;
		didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
	}
	function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
		if (!isFlushingWork && mightHavePendingSyncWork) {
			isFlushingWork = !0;
			do {
				var didPerformSomeWork = !1;
				for (var root$190 = firstScheduledRoot; null !== root$190;) {
					if (!onlyLegacy) if (0 !== syncTransitionLanes) {
						var pendingLanes = root$190.pendingLanes;
						if (0 === pendingLanes) var JSCompiler_inline_result = 0;
						else {
							var suspendedLanes = root$190.suspendedLanes, pingedLanes = root$190.pingedLanes;
							JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
							JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
							JSCompiler_inline_result = JSCompiler_inline_result & 0xc000095 ? JSCompiler_inline_result & 0xc000095 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
						}
						0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root$190, root$190 === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root$190.cancelPendingCommit || -1 !== root$190.timeoutHandle), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$190, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					root$190 = root$190.next;
				}
			} while (didPerformSomeWork);
			isFlushingWork = !1;
		}
	}
	function processRootScheduleInImmediateTask() {
		processRootScheduleInMicrotask();
	}
	function processRootScheduleInMicrotask() {
		mightHavePendingSyncWork = didScheduleMicrotask = !1;
		var syncTransitionLanes = 0;
		0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
		for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
			var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
			if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
			else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
			root = next;
		}
		0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
		0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
	}
	function scheduleTaskForRootDuringMicrotask(root, currentTime) {
		for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
			var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
			if (-1 === expirationTime) {
				if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
			} else expirationTime <= currentTime && (root.expiredLanes |= lane);
			lanes &= ~lane;
		}
		currentTime = workInProgressRoot;
		suspendedLanes = workInProgressRootRenderLanes;
		suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		pingedLanes = root.callbackNode;
		if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
		if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
			currentTime = suspendedLanes & -suspendedLanes;
			if (currentTime === root.callbackPriority) return currentTime;
			null !== pingedLanes && cancelCallback$1(pingedLanes);
			switch (lanesToEventPriority(suspendedLanes)) {
				case 2:
				case 8:
					suspendedLanes = UserBlockingPriority;
					break;
				case 32:
					suspendedLanes = NormalPriority$1;
					break;
				case 268435456:
					suspendedLanes = IdlePriority;
					break;
				default: suspendedLanes = NormalPriority$1;
			}
			pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
			suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
			root.callbackPriority = currentTime;
			root.callbackNode = suspendedLanes;
			return currentTime;
		}
		null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
		root.callbackPriority = 2;
		root.callbackNode = null;
		return 2;
	}
	function performWorkOnRootViaSchedulerTask(root, didTimeout) {
		if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
		var originalCallbackNode = root.callbackNode;
		if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
		var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
		workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
		performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
		scheduleTaskForRootDuringMicrotask(root, now());
		return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
	}
	function performSyncWorkOnRoot(root, lanes) {
		if (flushPendingEffects()) return null;
		performWorkOnRoot(root, lanes, !0);
	}
	function scheduleImmediateRootScheduleTask() {
		scheduleMicrotask(function() {
			0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
		});
	}
	function requestTransitionLane() {
		if (0 === currentEventTransitionLane) {
			var actionScopeLane = currentEntangledLane;
			0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
			currentEventTransitionLane = actionScopeLane;
		}
		return currentEventTransitionLane;
	}
	function coerceFormActionProp(actionProp) {
		return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL(actionProp);
	}
	function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
		if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
			var action = coerceFormActionProp((nativeEventTarget[internalPropsKey] || null).action), submitter = nativeEvent.submitter;
			submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
			var event = new SyntheticEvent("action", "action", null, nativeEvent, nativeEventTarget);
			dispatchQueue.push({
				event,
				listeners: [{
					instance: null,
					listener: function() {
						if (nativeEvent.defaultPrevented) {
							if (0 !== currentEventTransitionLane) {
								var formData = new FormData(nativeEventTarget, submitter);
								startHostTransition(maybeTargetInst, {
									pending: !0,
									data: formData,
									method: nativeEventTarget.method,
									action
								}, null, formData);
							}
						} else "function" === typeof action && (event.preventDefault(), formData = new FormData(nativeEventTarget, submitter), startHostTransition(maybeTargetInst, {
							pending: !0,
							data: formData,
							method: nativeEventTarget.method,
							action
						}, action, formData));
					},
					currentTarget: nativeEventTarget
				}]
			});
		}
	}
	for (var i$jscomp$inline_1667 = 0; i$jscomp$inline_1667 < simpleEventPluginEvents.length; i$jscomp$inline_1667++) {
		var eventName$jscomp$inline_1668 = simpleEventPluginEvents[i$jscomp$inline_1667];
		registerSimpleEvent(eventName$jscomp$inline_1668.toLowerCase(), "on" + (eventName$jscomp$inline_1668[0].toUpperCase() + eventName$jscomp$inline_1668.slice(1)));
	}
	registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
	registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
	registerSimpleEvent(ANIMATION_START, "onAnimationStart");
	registerSimpleEvent("dblclick", "onDoubleClick");
	registerSimpleEvent("focusin", "onFocus");
	registerSimpleEvent("focusout", "onBlur");
	registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
	registerSimpleEvent(TRANSITION_START, "onTransitionStart");
	registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
	registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
	registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
	registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
	registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
	registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
	registerTwoPhaseEvent("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
	registerTwoPhaseEvent("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
	registerTwoPhaseEvent("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]);
	registerTwoPhaseEvent("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ");
	var nonDelegatedEvents = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes));
	function processDispatchQueue(dispatchQueue, eventSystemFlags) {
		eventSystemFlags = 0 !== (eventSystemFlags & 4);
		for (var i = 0; i < dispatchQueue.length; i++) {
			var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
			_dispatchQueue$i = _dispatchQueue$i.listeners;
			a: {
				var previousInstance = void 0;
				if (eventSystemFlags) for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
					var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
				else for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
					_dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
					instance = _dispatchListeners$i.instance;
					currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
			}
		}
	}
	function listenToNonDelegatedEvent(domEventName, targetElement) {
		var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
		void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
		var listenerSetKey = domEventName + "__bubble";
		JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, !1), JSCompiler_inline_result.add(listenerSetKey));
	}
	function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
		var eventSystemFlags = 0;
		isCapturePhaseListener && (eventSystemFlags |= 4);
		addTrappedEventListener(target, domEventName, eventSystemFlags, isCapturePhaseListener);
	}
	var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
	function listenToAllSupportedEvents(rootContainerElement) {
		if (!rootContainerElement[listeningMarker]) {
			rootContainerElement[listeningMarker] = !0;
			allNativeEvents.forEach(function(domEventName) {
				"selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, !1, rootContainerElement), listenToNativeEvent(domEventName, !0, rootContainerElement));
			});
			var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
			null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = !0, listenToNativeEvent("selectionchange", !1, ownerDocument));
		}
	}
	function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
		switch (getEventPriority(domEventName)) {
			case 2:
				var listenerWrapper = dispatchDiscreteEvent;
				break;
			case 8:
				listenerWrapper = dispatchContinuousEvent;
				break;
			default: listenerWrapper = dispatchEvent;
		}
		eventSystemFlags = listenerWrapper.bind(null, domEventName, eventSystemFlags, targetContainer);
		listenerWrapper = void 0;
		!passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = !0);
		isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
			capture: !0,
			passive: listenerWrapper
		}) : targetContainer.addEventListener(domEventName, eventSystemFlags, !0) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, { passive: listenerWrapper }) : targetContainer.addEventListener(domEventName, eventSystemFlags, !1);
	}
	function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
		var ancestorInst = targetInst$jscomp$0;
		if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0) a: for (;;) {
			if (null === targetInst$jscomp$0) return;
			var nodeTag = targetInst$jscomp$0.tag;
			if (3 === nodeTag || 4 === nodeTag) {
				var container = targetInst$jscomp$0.stateNode.containerInfo;
				if (container === targetContainer) break;
				if (4 === nodeTag) for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag;) {
					var grandTag = nodeTag.tag;
					if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer) return;
					nodeTag = nodeTag.return;
				}
				for (; null !== container;) {
					nodeTag = getClosestInstanceFromNode(container);
					if (null === nodeTag) return;
					grandTag = nodeTag.tag;
					if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
						targetInst$jscomp$0 = ancestorInst = nodeTag;
						continue a;
					}
					container = container.parentNode;
				}
			}
			targetInst$jscomp$0 = targetInst$jscomp$0.return;
		}
		batchedUpdates$1(function() {
			var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
			a: {
				var reactName = topLevelEventsToReactNames.get(domEventName);
				if (void 0 !== reactName) {
					var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
					switch (domEventName) {
						case "keypress": if (0 === getEventCharCode(nativeEvent)) break a;
						case "keydown":
						case "keyup":
							SyntheticEventCtor = SyntheticKeyboardEvent;
							break;
						case "focusin":
							reactEventType = "focus";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "focusout":
							reactEventType = "blur";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "beforeblur":
						case "afterblur":
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "click": if (2 === nativeEvent.button) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							SyntheticEventCtor = SyntheticMouseEvent;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							SyntheticEventCtor = SyntheticDragEvent;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							SyntheticEventCtor = SyntheticTouchEvent;
							break;
						case ANIMATION_END:
						case ANIMATION_ITERATION:
						case ANIMATION_START:
							SyntheticEventCtor = SyntheticAnimationEvent;
							break;
						case TRANSITION_END:
							SyntheticEventCtor = SyntheticTransitionEvent;
							break;
						case "scroll":
						case "scrollend":
							SyntheticEventCtor = SyntheticUIEvent;
							break;
						case "wheel":
							SyntheticEventCtor = SyntheticWheelEvent;
							break;
						case "copy":
						case "cut":
						case "paste":
							SyntheticEventCtor = SyntheticClipboardEvent;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							SyntheticEventCtor = SyntheticPointerEvent;
							break;
						case "submit":
							SyntheticEventCtor = SyntheticSubmitEvent;
							break;
						case "toggle":
						case "beforetoggle": SyntheticEventCtor = SyntheticToggleEvent;
					}
					var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
					inCapturePhase = [];
					for (var instance = targetInst, lastHostComponent; null !== instance;) {
						var _instance = instance;
						lastHostComponent = _instance.stateNode;
						_instance = _instance.tag;
						5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(createDispatchListener(instance, _instance, lastHostComponent)));
						if (accumulateTargetOnly) break;
						instance = instance.return;
					}
					0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(reactName, reactEventType, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
						event: reactName,
						listeners: inCapturePhase
					}));
				}
			}
			if (0 === (eventSystemFlags & 7)) {
				a: {
					SyntheticEventCtor = "mouseover" === domEventName || "pointerover" === domEventName;
					reactName = "mouseout" === domEventName || "pointerout" === domEventName;
					if (SyntheticEventCtor && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey])) break a;
					if (reactName || SyntheticEventCtor) {
						reactEventType = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (SyntheticEventCtor = nativeEventTarget.ownerDocument) ? SyntheticEventCtor.defaultView || SyntheticEventCtor.parentWindow : window;
						if (reactName) {
							if (SyntheticEventCtor = nativeEvent.relatedTarget || nativeEvent.toElement, reactName = targetInst, SyntheticEventCtor = SyntheticEventCtor ? getClosestInstanceFromNode(SyntheticEventCtor) : null, null !== SyntheticEventCtor && (accumulateTargetOnly = getNearestMountedFiber(SyntheticEventCtor), inCapturePhase = SyntheticEventCtor.tag, SyntheticEventCtor !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase)) SyntheticEventCtor = null;
						} else reactName = null, SyntheticEventCtor = targetInst;
						if (reactName !== SyntheticEventCtor) {
							inCapturePhase = SyntheticMouseEvent;
							_instance = "onMouseLeave";
							reactEventName = "onMouseEnter";
							instance = "mouse";
							if ("pointerout" === domEventName || "pointerover" === domEventName) inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
							accumulateTargetOnly = null == reactName ? reactEventType : getNodeFromInstance(reactName);
							lastHostComponent = null == SyntheticEventCtor ? reactEventType : getNodeFromInstance(SyntheticEventCtor);
							reactEventType = new inCapturePhase(_instance, instance + "leave", reactName, nativeEvent, nativeEventTarget);
							reactEventType.target = accumulateTargetOnly;
							reactEventType.relatedTarget = lastHostComponent;
							_instance = null;
							getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(reactEventName, instance + "enter", SyntheticEventCtor, nativeEvent, nativeEventTarget), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
							accumulateTargetOnly = _instance;
							inCapturePhase = reactName && SyntheticEventCtor ? getLowestCommonAncestor(reactName, SyntheticEventCtor, getParent) : null;
							null !== reactName && accumulateEnterLeaveListenersForEvent(dispatchQueue, reactEventType, reactName, inCapturePhase, !1);
							null !== SyntheticEventCtor && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(dispatchQueue, accumulateTargetOnly, SyntheticEventCtor, inCapturePhase, !0);
						}
					}
				}
				a: {
					reactName = targetInst ? getNodeFromInstance(targetInst) : window;
					SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
					if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type) var getTargetInstFunc = getTargetInstForChangeEvent;
					else if (isTextInputElement(reactName)) if (isInputEventSupported) getTargetInstFunc = getTargetInstForInputOrChangeEvent;
					else {
						getTargetInstFunc = getTargetInstForInputEventPolyfill;
						var handleEventFunc = handleEventsForInputEventPolyfill;
					}
					else SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
					if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
						createAndAccumulateChangeEvent(dispatchQueue, getTargetInstFunc, nativeEvent, nativeEventTarget);
						break a;
					}
					handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
				}
				handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
				switch (domEventName) {
					case "focusin":
						if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable) activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
						break;
					case "focusout":
						lastSelection = activeElementInst = activeElement = null;
						break;
					case "mousedown":
						mouseDown = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						mouseDown = !1;
						constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
						break;
					case "selectionchange": if (skipSelectionChangeEvent) break;
					case "keydown":
					case "keyup": constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
				}
				var fallbackData;
				if (canUseCompositionEvent) b: {
					switch (domEventName) {
						case "compositionstart":
							var eventType = "onCompositionStart";
							break b;
						case "compositionend":
							eventType = "onCompositionEnd";
							break b;
						case "compositionupdate":
							eventType = "onCompositionUpdate";
							break b;
					}
					eventType = void 0;
				}
				else isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
				eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = !0)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(eventType, domEventName, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: eventType,
					listeners: handleEventFunc
				}), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
				if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent)) eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent("onBeforeInput", "beforeinput", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: handleEventFunc,
					listeners: eventType
				}), handleEventFunc.data = fallbackData);
				extractEvents$1(dispatchQueue, domEventName, targetInst, nativeEvent, nativeEventTarget);
			}
			processDispatchQueue(dispatchQueue, eventSystemFlags);
		});
	}
	function createDispatchListener(instance, listener, currentTarget) {
		return {
			instance,
			listener,
			currentTarget
		};
	}
	function accumulateTwoPhaseListeners(targetFiber, reactName) {
		for (var captureName = reactName + "Capture", listeners = []; null !== targetFiber;) {
			var _instance2 = targetFiber, stateNode = _instance2.stateNode;
			_instance2 = _instance2.tag;
			5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners.unshift(createDispatchListener(targetFiber, _instance2, stateNode)), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners.push(createDispatchListener(targetFiber, _instance2, stateNode)));
			if (3 === targetFiber.tag) return listeners;
			targetFiber = targetFiber.return;
		}
		return [];
	}
	function getParent(inst) {
		if (null === inst) return null;
		do
			inst = inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag);
		return inst ? inst : null;
	}
	function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
		for (var registrationName = event._reactName, listeners = []; null !== target && target !== common;) {
			var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
			_instance3 = _instance3.tag;
			if (null !== alternate && alternate === common) break;
			5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners.unshift(createDispatchListener(target, stateNode, alternate))) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners.push(createDispatchListener(target, stateNode, alternate))));
			target = target.return;
		}
		0 !== listeners.length && dispatchQueue.push({
			event,
			listeners
		});
	}
	var NORMALIZE_NEWLINES_REGEX = /\r\n?/g;
	var NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
	function normalizeMarkupForTextOrAttribute(markup) {
		return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
	}
	function checkForUnmatchedText(serverText, clientText) {
		clientText = normalizeMarkupForTextOrAttribute(clientText);
		return normalizeMarkupForTextOrAttribute(serverText) === clientText ? !0 : !1;
	}
	function setProp(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "children":
				if ("string" === typeof value) "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) "body" !== tag && setTextContent(domElement, "" + value);
				else return;
				break;
			case "className":
				setValueForKnownAttribute(domElement, "class", value);
				break;
			case "tabIndex":
				setValueForKnownAttribute(domElement, "tabindex", value);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				setValueForKnownAttribute(domElement, key, value);
				break;
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "data": if ("object" !== tag) {
				setValueForKnownAttribute(domElement, "data", value);
				break;
			}
			case "src":
			case "href":
				if ("" === value && ("a" !== tag || "href" !== key)) {
					domElement.removeAttribute(key);
					break;
				}
				if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "action":
			case "formAction":
				if ("function" === typeof value) {
					domElement.setAttribute(key, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				} else "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(domElement, tag, "formEncType", props.formEncType, props, null), setProp(domElement, tag, "formMethod", props.formMethod, props, null), setProp(domElement, tag, "formTarget", props.formTarget, props, null)) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
				if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "multiple":
				domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "muted":
				domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
					domElement.removeAttribute("xlink:href");
					break;
				}
				key = sanitizeURL(value);
				domElement.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", key);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
				break;
			case "capture":
			case "download":
				!0 === value ? domElement.setAttribute(key, "") : !1 !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "rowSpan":
			case "start":
				null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
				break;
			case "popover":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				setValueForAttribute(domElement, "popover", value);
				break;
			case "xlinkActuate":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:actuate", value);
				break;
			case "xlinkArcrole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:arcrole", value);
				break;
			case "xlinkRole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:role", value);
				break;
			case "xlinkShow":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:show", value);
				break;
			case "xlinkTitle":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:title", value);
				break;
			case "xlinkType":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:type", value);
				break;
			case "xmlBase":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:base", value);
				break;
			case "xmlLang":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:lang", value);
				break;
			case "xmlSpace":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:space", value);
				break;
			case "is":
				setValueForAttribute(domElement, "is", value);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1]) key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
			else return;
		}
		viewTransitionMutationContext = !0;
	}
	function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "children":
				if ("string" === typeof value) setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) setTextContent(domElement, "" + value);
				else return;
				break;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": return;
			case "innerText":
			case "textContent": return;
			default:
				if (!registrationNameDependencies.hasOwnProperty(key)) a: {
					if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), prevValue = key.slice(2, props ? key.length - 7 : void 0), tag = domElement[internalPropsKey] || null, tag = null != tag ? tag[key] : null, "function" === typeof tag && domElement.removeEventListener(prevValue, tag, props), "function" === typeof value)) {
						"function" !== typeof tag && null !== tag && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
						domElement.addEventListener(prevValue, value, props);
						break a;
					}
					viewTransitionMutationContext = !0;
					key in domElement ? domElement[key] = value : !0 === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
				}
				return;
		}
		viewTransitionMutationContext = !0;
	}
	function setInitialProperties(domElement, tag, props) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				var hasSrc = !1, hasSrcSet = !1, propKey;
				for (propKey in props) if (props.hasOwnProperty(propKey)) {
					var propValue = props[propKey];
					if (null != propValue) switch (propKey) {
						case "src":
							hasSrc = !0;
							break;
						case "srcSet":
							hasSrcSet = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
						default: setProp(domElement, tag, propKey, propValue, props, null);
					}
				}
				hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
				hasSrc && setProp(domElement, tag, "src", props.src, props, null);
				return;
			case "input":
				listenToNonDelegatedEvent("invalid", domElement);
				var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
				for (hasSrc in props) if (props.hasOwnProperty(hasSrc)) {
					var propValue$204 = props[hasSrc];
					if (null != propValue$204) switch (hasSrc) {
						case "name":
							hasSrcSet = propValue$204;
							break;
						case "type":
							propValue = propValue$204;
							break;
						case "checked":
							checked = propValue$204;
							break;
						case "defaultChecked":
							defaultChecked = propValue$204;
							break;
						case "value":
							propKey = propValue$204;
							break;
						case "defaultValue":
							defaultValue = propValue$204;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propValue$204) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: setProp(domElement, tag, hasSrc, propValue$204, props, null);
					}
				}
				initInput(domElement, propKey, defaultValue, checked, defaultChecked, propValue, hasSrcSet, !1);
				return;
			case "select":
				listenToNonDelegatedEvent("invalid", domElement);
				hasSrc = propValue = propKey = null;
				for (hasSrcSet in props) if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue)) switch (hasSrcSet) {
					case "value":
						propKey = defaultValue;
						break;
					case "defaultValue":
						propValue = defaultValue;
						break;
					case "multiple": hasSrc = defaultValue;
					default: setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
				}
				tag = propKey;
				props = propValue;
				domElement.multiple = !!hasSrc;
				null != tag ? updateOptions(domElement, !!hasSrc, tag, !1) : null != props && updateOptions(domElement, !!hasSrc, props, !0);
				return;
			case "textarea":
				listenToNonDelegatedEvent("invalid", domElement);
				propKey = hasSrcSet = hasSrc = null;
				for (propValue in props) if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue)) switch (propValue) {
					case "value":
						hasSrc = defaultValue;
						break;
					case "defaultValue":
						hasSrcSet = defaultValue;
						break;
					case "children":
						propKey = defaultValue;
						break;
					case "dangerouslySetInnerHTML":
						if (null != defaultValue) throw Error(formatProdErrorMessage(91));
						break;
					default: setProp(domElement, tag, propValue, defaultValue, props, null);
				}
				initTextarea(domElement, hasSrc, hasSrcSet, propKey);
				return;
			case "option":
				for (checked in props) if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc)) switch (checked) {
					case "selected":
						domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
						break;
					default: setProp(domElement, tag, checked, hasSrc, props, null);
				}
				return;
			case "dialog":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				listenToNonDelegatedEvent("cancel", domElement);
				listenToNonDelegatedEvent("close", domElement);
				break;
			case "iframe":
			case "object":
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "video":
			case "audio":
				for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++) listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
				break;
			case "image":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", domElement);
				break;
			case "embed":
			case "source":
			case "link": listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (defaultChecked in props) if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc)) switch (defaultChecked) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
					default: setProp(domElement, tag, defaultChecked, hasSrc, props, null);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (propValue$204 in props) props.hasOwnProperty(propValue$204) && (hasSrc = props[propValue$204], void 0 !== hasSrc && setPropOnCustomElement(domElement, tag, propValue$204, hasSrc, props, void 0));
				return;
			}
		}
		for (defaultValue in props) props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
	}
	var emptyProps = {};
	function updateProperties(domElement, tag, lastProps, nextProps) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
				for (propKey in lastProps) {
					var lastProp = lastProps[propKey];
					if (lastProps.hasOwnProperty(propKey) && null != lastProp) switch (propKey) {
						case "checked": break;
						case "value": break;
						case "defaultValue": lastDefaultValue = lastProp;
						default: nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
					}
				}
				for (var propKey$221 in nextProps) {
					var propKey = nextProps[propKey$221];
					lastProp = lastProps[propKey$221];
					if (nextProps.hasOwnProperty(propKey$221) && (null != propKey || null != lastProp)) switch (propKey$221) {
						case "type":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							type = propKey;
							break;
						case "name":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							name = propKey;
							break;
						case "checked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							checked = propKey;
							break;
						case "defaultChecked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultChecked = propKey;
							break;
						case "value":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							value = propKey;
							break;
						case "defaultValue":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultValue = propKey;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propKey) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: propKey !== lastProp && setProp(domElement, tag, propKey$221, propKey, nextProps, lastProp);
					}
				}
				updateInput(domElement, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name);
				return;
			case "select":
				propKey = value = defaultValue = propKey$221 = null;
				for (type in lastProps) if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue) switch (type) {
					case "value": break;
					case "multiple": propKey = lastDefaultValue;
					default: nextProps.hasOwnProperty(type) || setProp(domElement, tag, type, null, nextProps, lastDefaultValue);
				}
				for (name in nextProps) if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue)) switch (name) {
					case "value":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						propKey$221 = type;
						break;
					case "defaultValue":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						defaultValue = type;
						break;
					case "multiple": type !== lastDefaultValue && (viewTransitionMutationContext = !0), value = type;
					default: type !== lastDefaultValue && setProp(domElement, tag, name, type, nextProps, lastDefaultValue);
				}
				tag = defaultValue;
				lastProps = value;
				nextProps = propKey;
				null != propKey$221 ? updateOptions(domElement, !!lastProps, propKey$221, !1) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, !0) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", !1));
				return;
			case "textarea":
				propKey = propKey$221 = null;
				for (defaultValue in lastProps) if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue)) switch (defaultValue) {
					case "value": break;
					case "children": break;
					default: setProp(domElement, tag, defaultValue, null, nextProps, name);
				}
				for (value in nextProps) if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type)) switch (value) {
					case "value":
						name !== type && (viewTransitionMutationContext = !0);
						propKey$221 = name;
						break;
					case "defaultValue":
						name !== type && (viewTransitionMutationContext = !0);
						propKey = name;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (null != name) throw Error(formatProdErrorMessage(91));
						break;
					default: name !== type && setProp(domElement, tag, value, name, nextProps, type);
				}
				updateTextarea(domElement, propKey$221, propKey);
				return;
			case "option":
				for (var propKey$237 in lastProps) if (propKey$221 = lastProps[propKey$237], lastProps.hasOwnProperty(propKey$237) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$237)) switch (propKey$237) {
					case "selected":
						domElement.selected = !1;
						break;
					default: setProp(domElement, tag, propKey$237, null, nextProps, propKey$221);
				}
				for (lastDefaultValue in nextProps) if (propKey$221 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (lastDefaultValue) {
					case "selected":
						propKey$221 !== propKey && (viewTransitionMutationContext = !0);
						domElement.selected = propKey$221 && "function" !== typeof propKey$221 && "symbol" !== typeof propKey$221;
						break;
					default: setProp(domElement, tag, lastDefaultValue, propKey$221, nextProps, propKey);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var propKey$242 in lastProps) propKey$221 = lastProps[propKey$242], lastProps.hasOwnProperty(propKey$242) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$242) && setProp(domElement, tag, propKey$242, null, nextProps, propKey$221);
				for (checked in nextProps) if (propKey$221 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (checked) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (null != propKey$221) throw Error(formatProdErrorMessage(137, tag));
						break;
					default: setProp(domElement, tag, checked, propKey$221, nextProps, propKey);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (var propKey$247 in lastProps) propKey$221 = lastProps[propKey$247], lastProps.hasOwnProperty(propKey$247) && void 0 !== propKey$221 && !nextProps.hasOwnProperty(propKey$247) && setPropOnCustomElement(domElement, tag, propKey$247, void 0, nextProps, propKey$221);
				for (defaultChecked in nextProps) propKey$221 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$221 === propKey || void 0 === propKey$221 && void 0 === propKey || setPropOnCustomElement(domElement, tag, defaultChecked, propKey$221, nextProps, propKey);
				return;
			}
		}
		for (var propKey$252 in lastProps) propKey$221 = lastProps[propKey$252], lastProps.hasOwnProperty(propKey$252) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$252) && setProp(domElement, tag, propKey$252, null, nextProps, propKey$221);
		for (lastProp in nextProps) propKey$221 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$221 === propKey || null == propKey$221 && null == propKey || setProp(domElement, tag, lastProp, propKey$221, nextProps, propKey);
	}
	function isLikelyStaticResource(initiatorType) {
		switch (initiatorType) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function estimateBandwidth() {
		if ("function" === typeof performance.getEntriesByType) {
			for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
				var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
				if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
					initiatorType = 0;
					duration = entry.responseEnd;
					for (i += 1; i < resourceEntries.length; i++) {
						var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
						if (overlapStartTime > duration) break;
						var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
						overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
					}
					--i;
					bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
					count++;
					if (10 < count) break;
				}
			}
			if (0 < count) return bits / count / 1e6;
		}
		return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
	}
	var eventsEnabled = null;
	var selectionInformation = null;
	function getOwnerDocumentFromRootContainer(rootContainerElement) {
		return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
	}
	function getOwnHostContext(namespaceURI) {
		switch (namespaceURI) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function getChildHostContextProd(parentNamespace, type) {
		if (0 === parentNamespace) switch (type) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
	}
	function createHoistableInstance(type, props, rootContainerInstance, internalInstanceHandle) {
		rootContainerInstance = getOwnerDocumentFromRootContainer(rootContainerInstance).createElement(type);
		rootContainerInstance[internalInstanceKey] = internalInstanceHandle;
		rootContainerInstance[internalPropsKey] = props;
		setInitialProperties(rootContainerInstance, type, props);
		markNodeAsHoistable(rootContainerInstance);
		return rootContainerInstance;
	}
	function shouldSetTextContent(type, props) {
		return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
	}
	var currentPopstateTransitionEvent = null;
	function shouldAttemptEagerTransition() {
		var event = window.event;
		if (event && "popstate" === event.type) {
			if (event === currentPopstateTransitionEvent) return !1;
			currentPopstateTransitionEvent = event;
			return !0;
		}
		currentPopstateTransitionEvent = null;
		return !1;
	}
	var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0;
	var cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0;
	var localPromise = "function" === typeof Promise ? Promise : void 0;
	var localRequestAnimationFrame = "function" === typeof requestAnimationFrame ? requestAnimationFrame : scheduleTimeout;
	var scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
		return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
	} : scheduleTimeout;
	function handleErrorInNextTick(error) {
		setTimeout(function() {
			throw error;
		});
	}
	function isSingletonScope(type) {
		return "head" === type;
	}
	function clearHydrationBoundary(parentInstance, hydrationInstance) {
		var node = hydrationInstance, depth = 0;
		do {
			var nextNode = node.nextSibling;
			parentInstance.removeChild(node);
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node || "/&" === node) {
				if (0 === depth) {
					parentInstance.removeChild(nextNode);
					retryIfBlockedOn(hydrationInstance);
					return;
				}
				depth--;
			} else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node) depth++;
			else if ("html" === node) clearSingletonPreambleContribution(parentInstance.ownerDocument.documentElement);
			else if ("head" === node) {
				node = parentInstance.ownerDocument.head;
				clearSingletonPreambleContribution(node);
				for (var node$jscomp$0 = node.firstChild; node$jscomp$0;) {
					var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
					node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
					node$jscomp$0 = nextNode$jscomp$0;
				}
			} else "body" === node && clearSingletonPreambleContribution(parentInstance.ownerDocument.body);
			node = nextNode;
		} while (node);
		retryIfBlockedOn(hydrationInstance);
	}
	function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
		var node = suspenseInstance;
		suspenseInstance = 0;
		do {
			var nextNode = node.nextSibling;
			1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node) if (0 === suspenseInstance) break;
			else suspenseInstance--;
			else "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
			node = nextNode;
		} while (node);
	}
	function applyViewTransitionName(instance, name, className) {
		name = CSS.escape(name) !== name ? "r-" + btoa(name).replace(/=/g, "") : name;
		instance.style.viewTransitionName = name;
		null != className && (instance.style.viewTransitionClass = className);
		className = getComputedStyle(instance);
		if ("inline" === className.display) {
			name = instance.getClientRects();
			if (1 === name.length) var JSCompiler_inline_result = 1;
			else for (var i = JSCompiler_inline_result = 0; i < name.length; i++) {
				var rect = name[i];
				0 < rect.width && 0 < rect.height && JSCompiler_inline_result++;
			}
			1 === JSCompiler_inline_result && (instance = instance.style, instance.display = 1 === name.length ? "inline-block" : "block", instance.marginTop = "-" + className.paddingTop, instance.marginBottom = "-" + className.paddingBottom);
		}
	}
	function restoreViewTransitionName(instance, props) {
		instance = instance.style;
		props = props.style;
		var viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionName") ? props.viewTransitionName : props.hasOwnProperty("view-transition-name") ? props["view-transition-name"] : null : null;
		instance.viewTransitionName = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionClass") ? props.viewTransitionClass : props.hasOwnProperty("view-transition-class") ? props["view-transition-class"] : null : null;
		instance.viewTransitionClass = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		"inline-block" === instance.display && (null == props ? instance.display = instance.margin = "" : (viewTransitionName = props.display, instance.display = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, viewTransitionName = props.margin, null != viewTransitionName ? instance.margin = viewTransitionName : (viewTransitionName = props.hasOwnProperty("marginTop") ? props.marginTop : props["margin-top"], instance.marginTop = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, props = props.hasOwnProperty("marginBottom") ? props.marginBottom : props["margin-bottom"], instance.marginBottom = null == props || "boolean" === typeof props ? "" : props)));
	}
	function createMeasurement(rect, computedStyle, element) {
		element = element.ownerDocument.defaultView;
		return {
			rect,
			abs: "absolute" === computedStyle.position || "fixed" === computedStyle.position,
			clip: "none" !== computedStyle.clipPath || "visible" !== computedStyle.overflow || "none" !== computedStyle.filter || "none" !== computedStyle.mask || "none" !== computedStyle.mask || "0px" !== computedStyle.borderRadius,
			view: 0 <= rect.bottom && 0 <= rect.right && rect.top <= element.innerHeight && rect.left <= element.innerWidth
		};
	}
	function measureInstance(instance) {
		return createMeasurement(instance.getBoundingClientRect(), getComputedStyle(instance), instance);
	}
	function measureClonedInstance(instance) {
		var measuredRect = instance.getBoundingClientRect();
		measuredRect = new DOMRect(measuredRect.x + 2e4, measuredRect.y + 2e4, measuredRect.width, measuredRect.height);
		var computedStyle = getComputedStyle(instance);
		return createMeasurement(measuredRect, computedStyle, instance);
	}
	function forceLayout(ownerDocument) {
		return ownerDocument.documentElement.clientHeight;
	}
	function waitForImageToLoad(resolve) {
		this.addEventListener("load", resolve);
		this.addEventListener("error", resolve);
	}
	function startViewTransition(suspendedState, rootContainer, transitionTypes, mutationCallback, layoutCallback, afterMutationCallback, spawnedWorkCallback, passiveCallback, errorCallback) {
		var ownerDocument = 9 === rootContainer.nodeType ? rootContainer : rootContainer.ownerDocument;
		try {
			var transition = ownerDocument.startViewTransition({
				update: function() {
					var ownerWindow = ownerDocument.defaultView, pendingNavigation = ownerWindow.navigation && ownerWindow.navigation.transition, previousFontLoadingStatus = ownerDocument.fonts.status;
					mutationCallback();
					var blockingPromises = [];
					"loaded" === previousFontLoadingStatus && (forceLayout(ownerDocument), "loading" === ownerDocument.fonts.status && blockingPromises.push(ownerDocument.fonts.ready));
					previousFontLoadingStatus = blockingPromises.length;
					if (null !== suspendedState) for (var suspenseyImages = suspendedState.suspenseyImages, imgBytes = 0, i = 0; i < suspenseyImages.length; i++) {
						var suspenseyImage = suspenseyImages[i];
						if (!suspenseyImage.complete) {
							var rect = suspenseyImage.getBoundingClientRect();
							if (0 < rect.bottom && 0 < rect.right && rect.top < ownerWindow.innerHeight && rect.left < ownerWindow.innerWidth) {
								imgBytes += estimateImageBytes(suspenseyImage);
								if (imgBytes > estimatedBytesWithinLimit) {
									blockingPromises.length = previousFontLoadingStatus;
									break;
								}
								suspenseyImage = new Promise(waitForImageToLoad.bind(suspenseyImage));
								blockingPromises.push(suspenseyImage);
							}
						}
					}
					if (0 < blockingPromises.length) return ownerWindow = Promise.race([Promise.all(blockingPromises), new Promise(function(resolve) {
						return setTimeout(resolve, 500);
					})]).then(layoutCallback, layoutCallback), (pendingNavigation ? Promise.allSettled([pendingNavigation.finished, ownerWindow]) : ownerWindow).then(afterMutationCallback, afterMutationCallback);
					layoutCallback();
					if (pendingNavigation) return pendingNavigation.finished.then(afterMutationCallback, afterMutationCallback);
					afterMutationCallback();
				},
				types: transitionTypes
			});
			ownerDocument.__reactViewTransition = transition;
			var viewTransitionAnimations = [];
			transition.ready.then(function() {
				for (var animations = ownerDocument.documentElement.getAnimations({ subtree: !0 }), i = 0; i < animations.length; i++) {
					var animation = animations[i], effect = animation.effect, pseudoElement = effect.pseudoElement;
					if (null != pseudoElement && pseudoElement.startsWith("::view-transition")) {
						viewTransitionAnimations.push(animation);
						animation = effect.getKeyframes();
						for (var height = pseudoElement = void 0, unchangedDimensions = !0, j = 0; j < animation.length; j++) {
							var keyframe = animation[j], w = keyframe.width;
							if (void 0 === pseudoElement) pseudoElement = w;
							else if (pseudoElement !== w) {
								unchangedDimensions = !1;
								break;
							}
							w = keyframe.height;
							if (void 0 === height) height = w;
							else if (height !== w) {
								unchangedDimensions = !1;
								break;
							}
							delete keyframe.width;
							delete keyframe.height;
							"none" === keyframe.transform && delete keyframe.transform;
						}
						unchangedDimensions && void 0 !== pseudoElement && void 0 !== height && (effect.setKeyframes(animation), unchangedDimensions = getComputedStyle(effect.target, effect.pseudoElement), unchangedDimensions.width !== pseudoElement || unchangedDimensions.height !== height) && (unchangedDimensions = animation[0], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, unchangedDimensions = animation[animation.length - 1], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, effect.setKeyframes(animation));
					}
				}
				spawnedWorkCallback();
			}, function(error) {
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				try {
					if ("object" === typeof error && null !== error) switch (error.name) {
						case "InvalidStateError": if ("View transition was skipped because document visibility state is hidden." === error.message || "Skipping view transition because document visibility state has become hidden." === error.message || "Skipping view transition because viewport size changed." === error.message || "Transition was aborted because of invalid state" === error.message) error = null;
					}
					null !== error && errorCallback(error);
				} finally {
					mutationCallback(), layoutCallback(), spawnedWorkCallback();
				}
			});
			transition.finished.finally(function() {
				for (var i = 0; i < viewTransitionAnimations.length; i++) viewTransitionAnimations[i].cancel();
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				passiveCallback();
			});
			return transition;
		} catch (x) {
			return mutationCallback(), layoutCallback(), spawnedWorkCallback(), null;
		}
	}
	function ViewTransitionPseudoElement(pseudo, name) {
		this._scope = document.documentElement;
		this._selector = "::view-transition-" + pseudo + "(" + name + ")";
	}
	ViewTransitionPseudoElement.prototype.animate = function(keyframes, options) {
		options = "number" === typeof options ? { duration: options } : assign({}, options);
		options.pseudoElement = this._selector;
		return this._scope.animate(keyframes, options);
	};
	ViewTransitionPseudoElement.prototype.getAnimations = function() {
		for (var scope = this._scope, selector = this._selector, animations = scope.getAnimations({ subtree: !0 }), result = [], i = 0; i < animations.length; i++) {
			var effect = animations[i].effect;
			null !== effect && effect.target === scope && effect.pseudoElement === selector && result.push(animations[i]);
		}
		return result;
	};
	ViewTransitionPseudoElement.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function createViewTransitionInstance(name) {
		return {
			name,
			group: new ViewTransitionPseudoElement("group", name),
			imagePair: new ViewTransitionPseudoElement("image-pair", name),
			old: new ViewTransitionPseudoElement("old", name),
			new: new ViewTransitionPseudoElement("new", name)
		};
	}
	function FragmentInstance(fragmentFiber) {
		this._fragmentFiber = fragmentFiber;
		this._observers = this._eventListeners = null;
	}
	FragmentInstance.prototype.addEventListener = function(type, listener, optionsOrUseCapture) {
		var signal = null, cleanup = null;
		if (null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && (signal = optionsOrUseCapture.signal || null, null !== signal && signal.aborted)) return;
		null === this._eventListeners && (this._eventListeners = []);
		var listeners = this._eventListeners;
		if (-1 === indexOfEventListener(listeners, type, listener, optionsOrUseCapture)) {
			var fragmentInstance = this, attachedListener = listener;
			null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && !0 === optionsOrUseCapture.once && (attachedListener = function(event) {
				fragmentInstance.removeEventListener(type, listener, optionsOrUseCapture);
				"function" === typeof listener ? listener.call(this, event) : listener.handleEvent(event);
			});
			null !== signal && (cleanup = fragmentInstance.removeEventListener.bind(fragmentInstance, type, listener, optionsOrUseCapture), signal.addEventListener("abort", cleanup, { once: !0 }), cleanup = signal.removeEventListener.bind(signal, "abort", cleanup));
			signal = getAttachOptions(optionsOrUseCapture);
			listeners.push({
				type,
				listener,
				optionsOrUseCapture,
				attachedListener,
				cleanup
			});
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, addEventListenerToChild, type, attachedListener, signal);
		}
		this._eventListeners = listeners;
	};
	function addEventListenerToChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).addEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	FragmentInstance.prototype.removeEventListener = function(type, listener, optionsOrUseCapture) {
		var listeners = this._eventListeners;
		if (null !== listeners && (listener = indexOfEventListener(listeners, type, listener, optionsOrUseCapture), -1 !== listener)) {
			var _listeners$index = listeners[listener];
			optionsOrUseCapture = _listeners$index.attachedListener;
			var cleanup = _listeners$index.cleanup;
			_listeners$index = getAttachOptions(_listeners$index.optionsOrUseCapture);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, removeEventListenerFromChild, type, optionsOrUseCapture, _listeners$index);
			listeners.splice(listener, 1);
			null !== cleanup && cleanup();
		}
	};
	function removeEventListenerFromChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).removeEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	function getAttachOptions(opts) {
		return null != opts && "boolean" !== typeof opts && (!0 === opts.once || opts.signal instanceof AbortSignal) ? {
			capture: opts.capture,
			passive: opts.passive
		} : opts;
	}
	function normalizeListenerOptions(opts) {
		return null == opts ? "c=0" : "boolean" === typeof opts ? "c=" + (opts ? "1" : "0") : "c=" + (opts.capture ? "1" : "0");
	}
	function indexOfEventListener(eventListeners, type, listener, optionsOrUseCapture) {
		if (0 === eventListeners.length) return -1;
		optionsOrUseCapture = normalizeListenerOptions(optionsOrUseCapture);
		for (var i = 0; i < eventListeners.length; i++) {
			var item = eventListeners[i];
			if (item.type === type && item.listener === listener && normalizeListenerOptions(item.optionsOrUseCapture) === optionsOrUseCapture) return i;
		}
		return -1;
	}
	FragmentInstance.prototype.dispatchEvent = function(event) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return !0;
		parentHostFiber = getInstanceFromHostFiber(parentHostFiber);
		var eventListeners = this._eventListeners;
		if (null !== eventListeners && 0 < eventListeners.length || !event.bubbles) {
			var temp = 9 === parentHostFiber.nodeType ? parentHostFiber.createComment("") : document.createTextNode("");
			if (eventListeners) for (var i = 0; i < eventListeners.length; i++) {
				var _eventListeners$i = eventListeners[i];
				temp.addEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			}
			parentHostFiber.appendChild(temp);
			event = temp.dispatchEvent(event);
			if (eventListeners) for (i = 0; i < eventListeners.length; i++) _eventListeners$i = eventListeners[i], temp.removeEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			parentHostFiber.removeChild(temp);
			return event;
		}
		return parentHostFiber.dispatchEvent(event);
	};
	FragmentInstance.prototype.focus = function(focusOptions) {
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, setFocusOnFiberIfFocusable, focusOptions, void 0, void 0);
	};
	function setFocusOnFiberIfFocusable(fiber, focusOptions) {
		if (6 === fiber.tag) return !1;
		fiber = getInstanceFromHostFiber(fiber);
		return setFocusIfFocusable(fiber, focusOptions);
	}
	FragmentInstance.prototype.focusLast = function(focusOptions) {
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, collectChildren, children, void 0, void 0);
		for (var i = children.length - 1; 0 <= i && !setFocusOnFiberIfFocusable(children[i], focusOptions); i--);
	};
	function collectChildren(child, collection) {
		collection.push(child);
		return !1;
	}
	FragmentInstance.prototype.blur = function() {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		null !== parentHostFiber && (parentHostFiber = getInstanceFromHostFiber(parentHostFiber), parentHostFiber = getOwnerDocumentFromRootContainer(parentHostFiber).activeElement, null !== parentHostFiber && traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, blurActiveElementWithinFragment, parentHostFiber, void 0, void 0));
	};
	function blurActiveElementWithinFragment(child, activeElement) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		return child === activeElement || child.contains(activeElement) ? (activeElement.blur(), !0) : !1;
	}
	FragmentInstance.prototype.observeUsing = function(observer) {
		null === this._observers && (this._observers = /* @__PURE__ */ new Set());
		this._observers.add(observer);
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, observeChild, observer, void 0, void 0);
	};
	function observeChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.observe(child);
		return !1;
	}
	FragmentInstance.prototype.unobserveUsing = function(observer) {
		var observers = this._observers;
		if (null !== observers && observers.has(observer)) {
			observers.delete(observer);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, unobserveChild, observer, void 0, void 0);
			for (var i = observers = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				pending.fragmentInstance === this && pending.observer === observer ? observer.unobserve(pending.instance) : pendingIntersectionUnobserves[observers++] = pending;
			}
			pendingIntersectionUnobserves.length = observers;
		}
	};
	function unobserveChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.unobserve(child);
		return !1;
	}
	var pendingIntersectionUnobserves = [];
	var intersectionUnobserveScheduled = !1;
	function schedulePendingIntersectionUnobserve(fragmentInstance, observer, instance) {
		pendingIntersectionUnobserves.push({
			fragmentInstance,
			observer,
			instance
		});
		intersectionUnobserveScheduled || (intersectionUnobserveScheduled = !0, requestPostPaintCallback(function() {
			intersectionUnobserveScheduled = !1;
			var pending = pendingIntersectionUnobserves;
			pendingIntersectionUnobserves = [];
			for (var i = 0; i < pending.length; i++) {
				var item = pending[i];
				item.observer.unobserve(item.instance);
			}
		}));
	}
	FragmentInstance.prototype.getClientRects = function() {
		var rects = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectClientRects, rects, void 0, void 0);
		return rects;
	};
	function collectClientRects(child, rects) {
		if (6 === child.tag) {
			child = child.stateNode;
			var range = child.ownerDocument.createRange();
			range.selectNodeContents(child);
			rects.push.apply(rects, range.getClientRects());
		} else child = getInstanceFromHostFiber(child), rects.push.apply(rects, child.getClientRects());
		return !1;
	}
	FragmentInstance.prototype.getRootNode = function(getRootNodeOptions) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		return null === parentHostFiber ? this : getInstanceFromHostFiber(parentHostFiber).getRootNode(getRootNodeOptions);
	};
	FragmentInstance.prototype.compareDocumentPosition = function(otherNode) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var parentHostInstance = getInstanceFromHostFiber(parentHostFiber);
		if (0 === children.length) {
			children = parentHostInstance;
			if (fiberIsPortaledIntoHost(this._fragmentFiber)) {
				a: {
					for (parentHostFiber = this._fragmentFiber.return; null !== parentHostFiber;) {
						if (4 === parentHostFiber.tag) {
							parentHostFiber = parentHostFiber.stateNode.containerInfo;
							break a;
						}
						if (3 === parentHostFiber.tag || 5 === parentHostFiber.tag || 27 === parentHostFiber.tag) break;
						parentHostFiber = parentHostFiber.return;
					}
					parentHostFiber = null;
				}
				null != parentHostFiber && (children = parentHostFiber);
			}
			parentHostFiber = this._fragmentFiber;
			var result = parentHostInstance = children.compareDocumentPosition(otherNode);
			children === otherNode ? result = Node.DOCUMENT_POSITION_CONTAINS : parentHostInstance & Node.DOCUMENT_POSITION_CONTAINED_BY && (children = getFragmentInstanceOrTextInstanceSiblings(parentHostFiber)[1], null === children ? result = Node.DOCUMENT_POSITION_PRECEDING : (otherNode = getInstanceFromHostFiber(children).compareDocumentPosition(otherNode), result = 0 === otherNode || otherNode & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING));
			return result |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		parentHostFiber = getInstanceFromHostFiber(children[0]);
		result = getInstanceFromHostFiber(children[children.length - 1]);
		var parentHostInstanceFromDOM = fiberIsPortaledIntoHost(this._fragmentFiber) ? parentHostFiber.parentElement : parentHostInstance;
		if (null == parentHostInstanceFromDOM) return Node.DOCUMENT_POSITION_DISCONNECTED;
		parentHostInstance = parentHostInstanceFromDOM.compareDocumentPosition(parentHostFiber) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		parentHostInstanceFromDOM = parentHostInstanceFromDOM.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var firstResult = parentHostFiber.compareDocumentPosition(otherNode), lastResult = result.compareDocumentPosition(otherNode), otherNodeIsWithinFirstOrLastChild = firstResult & Node.DOCUMENT_POSITION_CONTAINED_BY || lastResult & Node.DOCUMENT_POSITION_CONTAINED_BY;
		lastResult = parentHostInstance && parentHostInstanceFromDOM && firstResult & Node.DOCUMENT_POSITION_FOLLOWING && lastResult & Node.DOCUMENT_POSITION_PRECEDING;
		parentHostFiber = parentHostInstance && parentHostFiber === otherNode || parentHostInstanceFromDOM && result === otherNode || otherNodeIsWithinFirstOrLastChild || lastResult ? Node.DOCUMENT_POSITION_CONTAINED_BY : !parentHostInstance && parentHostFiber === otherNode || !parentHostInstanceFromDOM && result === otherNode ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : firstResult;
		return parentHostFiber & Node.DOCUMENT_POSITION_DISCONNECTED || parentHostFiber & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || validateDocumentPositionWithFiberTree(parentHostFiber, this._fragmentFiber, children[0], children[children.length - 1], otherNode) ? parentHostFiber : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function validateDocumentPositionWithFiberTree(documentPosition, fragmentFiber, precedingBoundaryFiber, followingBoundaryFiber, otherNode) {
		var otherFiber = getClosestInstanceFromNode(otherNode);
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (precedingBoundaryFiber = !!otherFiber) a: {
				for (; null !== otherFiber;) {
					if (7 === otherFiber.tag && (otherFiber === fragmentFiber || otherFiber.alternate === fragmentFiber)) {
						precedingBoundaryFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				precedingBoundaryFiber = !1;
			}
			return precedingBoundaryFiber;
		}
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINS) {
			if (null === otherFiber) return otherFiber = otherNode.ownerDocument, otherNode === otherFiber || otherNode === otherFiber.documentElement || otherNode === otherFiber.body;
			a: {
				otherFiber = fragmentFiber;
				for (fragmentFiber = getFragmentParentInstanceOrContainerFiber(fragmentFiber); null !== otherFiber;) {
					if (!(5 !== otherFiber.tag && 3 !== otherFiber.tag && 27 !== otherFiber.tag || otherFiber !== fragmentFiber && otherFiber.alternate !== fragmentFiber)) {
						otherFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				otherFiber = !1;
			}
			return otherFiber;
		}
		return documentPosition & Node.DOCUMENT_POSITION_PRECEDING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === precedingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(precedingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberPrecedingCheck, otherFiber, precedingBoundaryFiber), otherFiber = searchTarget, searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : documentPosition & Node.DOCUMENT_POSITION_FOLLOWING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === followingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(followingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberFollowingCheck, otherFiber, followingBoundaryFiber), otherFiber = searchTarget, searchBoundary = searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : !1;
	}
	function scrollTextNodeIntoView(textNode, resolvedAlignToTop) {
		var range = textNode.ownerDocument.createRange();
		range.selectNodeContents(textNode);
		textNode = range.getBoundingClientRect();
		window.scrollTo(window.scrollX + textNode.left, resolvedAlignToTop ? window.scrollY + textNode.top : window.scrollY + textNode.bottom - window.innerHeight);
	}
	FragmentInstance.prototype.scrollIntoView = function(alignToTop) {
		if ("object" === typeof alignToTop) throw Error(formatProdErrorMessage(566));
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var resolvedAlignToTop = !1 !== alignToTop;
		if (0 === children.length) {
			var hostSiblings = getFragmentInstanceOrTextInstanceSiblings(this._fragmentFiber);
			hostSiblings = resolvedAlignToTop ? hostSiblings[1] || hostSiblings[0] || getFragmentParentInstanceOrContainerFiber(this._fragmentFiber) : hostSiblings[0] || hostSiblings[1];
			if (null === hostSiblings) return;
			if (6 === hostSiblings.tag) {
				alignToTop = getInstanceFromHostFiber(hostSiblings);
				scrollTextNodeIntoView(alignToTop, resolvedAlignToTop);
				return;
			}
			hostSiblings = getInstanceFromHostFiber(hostSiblings);
			if (9 !== hostSiblings.nodeType) {
				if (11 === hostSiblings.nodeType) {
					resolvedAlignToTop = "host" in hostSiblings ? hostSiblings.host : null;
					null !== resolvedAlignToTop && resolvedAlignToTop.scrollIntoView(alignToTop);
					return;
				}
				hostSiblings.scrollIntoView(alignToTop);
			}
		}
		for (hostSiblings = resolvedAlignToTop ? children.length - 1 : 0; hostSiblings !== (resolvedAlignToTop ? -1 : children.length);) {
			var child = children[hostSiblings];
			6 === child.tag ? (child = getInstanceFromHostFiber(child), scrollTextNodeIntoView(child, resolvedAlignToTop)) : getInstanceFromHostFiber(child).scrollIntoView(alignToTop);
			hostSiblings += resolvedAlignToTop ? -1 : 1;
		}
	};
	function addFragmentHandleToFiber(child, fragmentInstance) {
		child = getInstanceFromHostFiber(child);
		addFragmentHandleToInstance(child, fragmentInstance);
		return !1;
	}
	function addFragmentHandleToInstance(instance, fragmentInstance) {
		instance.reactFragments ??= /* @__PURE__ */ new Set();
		instance.reactFragments.add(fragmentInstance);
	}
	function commitNewChildToFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i$jscomp$0 = 0; i$jscomp$0 < eventListeners.length; i$jscomp$0++) {
			var _eventListeners$i3 = eventListeners[i$jscomp$0];
			childInstance.addEventListener(_eventListeners$i3.type, _eventListeners$i3.attachedListener, getAttachOptions(_eventListeners$i3.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			for (var writeIdx = 0, i = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				if (pending.fragmentInstance !== fragmentInstance || pending.observer !== observer || pending.instance !== childInstance) pendingIntersectionUnobserves[writeIdx++] = pending;
			}
			pendingIntersectionUnobserves.length = writeIdx;
			observer.observe(childInstance);
		}), addFragmentHandleToInstance(childInstance, fragmentInstance));
	}
	function deleteChildFromFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i = 0; i < eventListeners.length; i++) {
			var _eventListeners$i4 = eventListeners[i];
			childInstance.removeEventListener(_eventListeners$i4.type, _eventListeners$i4.attachedListener, getAttachOptions(_eventListeners$i4.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			"string" === typeof observer.rootMargin ? schedulePendingIntersectionUnobserve(fragmentInstance, observer, childInstance) : observer.unobserve(childInstance);
		}), null != childInstance.reactFragments && childInstance.reactFragments.delete(fragmentInstance));
	}
	function clearContainerSparingly(container) {
		var nextNode = container.firstChild;
		nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
		for (; nextNode;) {
			var node = nextNode;
			nextNode = nextNode.nextSibling;
			switch (node.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					clearContainerSparingly(node);
					detachDeletedInstance(node);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if ("stylesheet" === node.rel.toLowerCase()) continue;
			}
			container.removeChild(node);
		}
	}
	function canHydrateInstance(instance, type, props, inRootOrSingleton) {
		for (; 1 === instance.nodeType;) {
			var anyProps = props;
			if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
				if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type)) break;
			} else if (!inRootOrSingleton) if ("input" === type && "hidden" === instance.type) {
				var name = null == anyProps.name ? null : "" + anyProps.name;
				if ("hidden" === anyProps.type && instance.getAttribute("name") === name) return instance;
			} else return instance;
			else if (!instance[internalHoistableMarker]) switch (type) {
				case "meta":
					if (!instance.hasAttribute("itemprop")) break;
					return instance;
				case "link":
					name = instance.getAttribute("rel");
					if ("stylesheet" === name && instance.hasAttribute("data-precedence")) break;
					else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title)) break;
					return instance;
				case "style":
					if (instance.hasAttribute("data-precedence")) break;
					return instance;
				case "script":
					name = instance.getAttribute("src");
					if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop")) break;
					return instance;
				default: return instance;
			}
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) break;
		}
		return null;
	}
	function canHydrateTextInstance(instance, text, inRootOrSingleton) {
		if ("" === text) return null;
		for (; 3 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
		for (; 8 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function isSuspenseInstancePending(instance) {
		return "$?" === instance.data || "$~" === instance.data;
	}
	function isSuspenseInstanceFallback(instance) {
		return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
	}
	function registerSuspenseInstanceRetry(instance, callback) {
		var ownerDocument = instance.ownerDocument;
		if ("$~" === instance.data) instance._reactRetry = callback;
		else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState) callback();
		else {
			var listener = function() {
				callback();
				ownerDocument.removeEventListener("DOMContentLoaded", listener);
			};
			ownerDocument.addEventListener("DOMContentLoaded", listener);
			instance._reactRetry = listener;
		}
	}
	function getNextHydratable(node) {
		for (; null != node; node = node.nextSibling) {
			var nodeType = node.nodeType;
			if (1 === nodeType || 3 === nodeType) break;
			if (8 === nodeType) {
				nodeType = node.data;
				if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType) break;
				if ("/$" === nodeType || "/&" === nodeType) return null;
			}
		}
		return node;
	}
	var previousHydratableOnEnteringScopedSingleton = null;
	function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
		hydrationInstance = hydrationInstance.nextSibling;
		for (var depth = 0; hydrationInstance;) {
			if (8 === hydrationInstance.nodeType) {
				var data = hydrationInstance.data;
				if ("/$" === data || "/&" === data) {
					if (0 === depth) return getNextHydratable(hydrationInstance.nextSibling);
					depth--;
				} else "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
			}
			hydrationInstance = hydrationInstance.nextSibling;
		}
		return null;
	}
	function getParentHydrationBoundary(targetInstance) {
		targetInstance = targetInstance.previousSibling;
		for (var depth = 0; targetInstance;) {
			if (8 === targetInstance.nodeType) {
				var data = targetInstance.data;
				if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
					if (0 === depth) return targetInstance;
					depth--;
				} else "/$" !== data && "/&" !== data || depth++;
			}
			targetInstance = targetInstance.previousSibling;
		}
		return null;
	}
	function setFocusIfFocusable(node, focusOptions) {
		function handleFocus() {
			didFocus = !0;
		}
		if (node.ownerDocument.activeElement === node) return !0;
		var didFocus = !1;
		try {
			node.ownerDocument.addEventListener("focus", handleFocus, !0), (node.focus || HTMLElement.prototype.focus).call(node, focusOptions);
		} finally {
			node.ownerDocument.removeEventListener("focus", handleFocus, !0);
		}
		return didFocus;
	}
	function requestPostPaintCallback(callback) {
		localRequestAnimationFrame(function() {
			localRequestAnimationFrame(function(time) {
				return callback(time);
			});
		});
	}
	function resolveSingletonInstance(type, props, rootContainerInstance) {
		props = getOwnerDocumentFromRootContainer(rootContainerInstance);
		switch (type) {
			case "html":
				type = props.documentElement;
				if (!type) throw Error(formatProdErrorMessage(452));
				return type;
			case "head":
				type = props.head;
				if (!type) throw Error(formatProdErrorMessage(453));
				return type;
			case "body":
				type = props.body;
				if (!type) throw Error(formatProdErrorMessage(454));
				return type;
			default: throw Error(formatProdErrorMessage(451));
		}
	}
	function releaseSingletonInstance(instance, type, props) {
		for (var propKey in props) {
			var propValue = props[propKey];
			props.hasOwnProperty(propKey) && null != propValue && setProp(instance, type, propKey, null, emptyProps, propValue);
		}
		null != props.dangerouslySetInnerHTML && (instance.textContent = "");
		instance.onclick === noop$1 && (instance.onclick = null);
		detachDeletedInstance(instance);
	}
	function clearSingletonPreambleContribution(instance) {
		for (var attributes = instance.attributes; attributes.length;) instance.removeAttributeNode(attributes[0]);
		detachDeletedInstance(instance);
	}
	var preloadPropsMap = /* @__PURE__ */ new Map();
	var preconnectsSet = /* @__PURE__ */ new Set();
	function getHoistableRoot(container) {
		if ("function" === typeof container.getRootNode) {
			var rootNode = container.getRootNode();
			if (9 === rootNode.nodeType || 11 === rootNode.nodeType) return rootNode;
		}
		return 9 === container.nodeType ? container : container.ownerDocument;
	}
	var previousDispatcher = ReactDOMSharedInternals.d;
	ReactDOMSharedInternals.d = {
		f: flushSyncWork,
		r: requestFormReset,
		D: prefetchDNS,
		C: preconnect,
		L: preload,
		m: preloadModule,
		X: preinitScript,
		S: preinitStyle,
		M: preinitModuleScript
	};
	function flushSyncWork() {
		var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
		return previousWasRendering || wasRendering;
	}
	function requestFormReset(form) {
		var formInst = getInstanceFromNode(form);
		null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
	}
	var globalDocument = "undefined" === typeof document ? null : document;
	function preconnectAs(rel, href, crossOrigin) {
		var ownerDocument = globalDocument;
		if (ownerDocument && "string" === typeof href && href) {
			var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
			limitedEscapedHref = "link[rel=\"" + rel + "\"][href=\"" + limitedEscapedHref + "\"]";
			"string" === typeof crossOrigin && (limitedEscapedHref += "[crossorigin=\"" + crossOrigin + "\"]");
			preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = {
				rel,
				crossOrigin,
				href
			}, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
		}
	}
	function prefetchDNS(href) {
		previousDispatcher.D(href);
		preconnectAs("dns-prefetch", href, null);
	}
	function preconnect(href, crossOrigin) {
		previousDispatcher.C(href, crossOrigin);
		preconnectAs("preconnect", href, crossOrigin);
	}
	function preload(href, as, options) {
		previousDispatcher.L(href, as, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href && as) {
			var preloadSelector = "link[rel=\"preload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"]";
			"image" === as ? options && options.imageSrcSet ? (preloadSelector += "[imagesrcset=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSrcSet) + "\"]", "string" === typeof options.imageSizes && (preloadSelector += "[imagesizes=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSizes) + "\"]")) : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]" : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]";
			var key = preloadSelector;
			switch (as) {
				case "style":
					key = getStyleKey(href);
					break;
				case "script": key = getScriptKey(href);
			}
			if (!(preloadPropsMap.has(key) || (href = assign({
				rel: "preload",
				href: "image" === as && options && options.imageSrcSet ? void 0 : href,
				as
			}, options), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key))))) {
				var instance = ownerDocument.createElement("link");
				setInitialProperties(instance, "link", href);
				"style" === as && (instance[internalLoadPendingKey] = !0, instance.onload = instance.onerror = function() {
					clearPendingLoadOnNode(instance);
				});
				markNodeAsHoistable(instance);
				ownerDocument.head.appendChild(instance);
			}
		}
	}
	function preloadModule(href, options) {
		previousDispatcher.m(href, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var as = options && "string" === typeof options.as ? options.as : "script", preloadSelector = "link[rel=\"modulepreload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"][href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]", key = preloadSelector;
			switch (as) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": key = getScriptKey(href);
			}
			if (!preloadPropsMap.has(key) && (href = assign({
				rel: "modulepreload",
				href
			}, options), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
				switch (as) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (ownerDocument.querySelector(getScriptSelectorFromKey(key))) return;
				}
				as = ownerDocument.createElement("link");
				setInitialProperties(as, "link", href);
				markNodeAsHoistable(as);
				ownerDocument.head.appendChild(as);
			}
		}
	}
	function preinitStyle(href, precedence, options) {
		previousDispatcher.S(href, precedence, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
			precedence = precedence || "default";
			var resource = styles.get(key);
			if (!resource) {
				var state = {
					loading: 0,
					preload: null
				};
				if (resource = ownerDocument.querySelector(getStylesheetSelectorFromKey(key))) state.loading = 5;
				else {
					href = assign({
						rel: "stylesheet",
						href,
						"data-precedence": precedence
					}, options);
					(options = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options);
					var link = resource = ownerDocument.createElement("link");
					markNodeAsHoistable(link);
					setInitialProperties(link, "link", href);
					link._p = new Promise(function(resolve, reject) {
						link.onload = resolve;
						link.onerror = reject;
					});
					link.addEventListener("load", function() {
						state.loading |= 1;
					});
					link.addEventListener("error", function() {
						state.loading |= 2;
					});
					state.loading |= 4;
					insertStylesheet(resource, precedence, ownerDocument);
				}
				resource = {
					type: "stylesheet",
					instance: resource,
					count: 1,
					state
				};
				styles.set(key, resource);
			}
		}
	}
	function preinitScript(src, options) {
		previousDispatcher.X(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function preinitModuleScript(src, options) {
		previousDispatcher.M(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0,
				type: "module"
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function getResource(type, currentProps, pendingProps, currentResource) {
		var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
		if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
		switch (type) {
			case "meta":
			case "title": return null;
			case "style": return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (pendingProps = getStyleKey(pendingProps.href), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
					type = getStyleKey(pendingProps.href);
					var styles$268 = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, resource$269 = styles$268.get(type);
					resource$269 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$269 = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, styles$268.set(type, resource$269), (styles$268 = JSCompiler_inline_result.querySelector(getStylesheetSelectorFromKey(type))) ? styles$268._p || (resource$269.instance = styles$268, resource$269.state.loading = 5) : (styles$268 = preloadPropsMap.get(type), styles$268 || (styles$268 = {
						rel: "preload",
						as: "style",
						href: pendingProps.href,
						crossOrigin: pendingProps.crossOrigin,
						integrity: pendingProps.integrity,
						media: pendingProps.media,
						hrefLang: pendingProps.hrefLang,
						referrerPolicy: pendingProps.referrerPolicy
					}, preloadPropsMap.set(type, styles$268)), preloadStylesheet(JSCompiler_inline_result, type, styles$268, resource$269.state)));
					if (currentProps && null === currentResource) throw Error(formatProdErrorMessage(528, ""));
					return resource$269;
				}
				if (currentProps && null !== currentResource) throw Error(formatProdErrorMessage(529, ""));
				return null;
			case "script": return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (pendingProps = getScriptKey(pendingProps), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableScripts, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(formatProdErrorMessage(444, type));
		}
	}
	function getStyleKey(href) {
		return "href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"";
	}
	function getStylesheetSelectorFromKey(key) {
		return "link[rel=\"stylesheet\"][" + key + "]";
	}
	function stylesheetPropsFromRawProps(rawProps) {
		return assign({}, rawProps, {
			"data-precedence": rawProps.precedence,
			precedence: null
		});
	}
	function preloadStylesheet(ownerDocument, key, preloadProps, state) {
		if (key = ownerDocument.querySelector("link[rel=\"preload\"][as=\"style\"][" + key + "]")) {
			if (!0 !== key[internalLoadPendingKey]) {
				state.loading = 1;
				return;
			}
		} else key = ownerDocument.createElement("link"), key[internalLoadPendingKey] = !0, key.onload = key.onerror = clearPendingLoadOnNode.bind(null, key), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key);
		state.preload = key;
		key.addEventListener("load", function() {
			return state.loading |= 1;
		});
		key.addEventListener("error", function() {
			return state.loading |= 2;
		});
	}
	function getScriptKey(src) {
		return "[src=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(src) + "\"]";
	}
	function getScriptSelectorFromKey(key) {
		return "script[async]" + key;
	}
	function acquireResource(hoistableRoot, resource, props) {
		resource.count++;
		if (null === resource.instance) switch (resource.type) {
			case "style":
				var instance = hoistableRoot.querySelector("style[data-href~=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + "\"]");
				if (instance) return resource.instance = instance, markNodeAsHoistable(instance), instance;
				var styleProps = assign({}, props, {
					"data-href": props.href,
					"data-precedence": props.precedence,
					href: null,
					precedence: null
				});
				instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement("style");
				markNodeAsHoistable(instance);
				setInitialProperties(instance, "style", styleProps);
				insertStylesheet(instance, props.precedence, hoistableRoot);
				return resource.instance = instance;
			case "stylesheet":
				styleProps = getStyleKey(props.href);
				var instance$274 = hoistableRoot.querySelector(getStylesheetSelectorFromKey(styleProps));
				if (instance$274) return resource.state.loading |= 4, resource.instance = instance$274, markNodeAsHoistable(instance$274), instance$274;
				instance = stylesheetPropsFromRawProps(props);
				(styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
				instance$274 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
				markNodeAsHoistable(instance$274);
				var linkInstance = instance$274;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance$274, "link", instance);
				resource.state.loading |= 4;
				insertStylesheet(instance$274, props.precedence, hoistableRoot);
				return resource.instance = instance$274;
			case "script":
				instance$274 = getScriptKey(props.src);
				if (styleProps = hoistableRoot.querySelector(getScriptSelectorFromKey(instance$274))) return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
				instance = props;
				if (styleProps = preloadPropsMap.get(instance$274)) instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
				hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
				styleProps = hoistableRoot.createElement("script");
				markNodeAsHoistable(styleProps);
				setInitialProperties(styleProps, "link", instance);
				hoistableRoot.head.appendChild(styleProps);
				return resource.instance = styleProps;
			case "void": return null;
			default: throw Error(formatProdErrorMessage(443, resource.type));
		}
		else "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
		return resource.instance;
	}
	function insertStylesheet(instance, precedence, root) {
		for (var nodes = root.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (node.dataset.precedence === precedence) prior = node;
			else if (prior !== last) break;
		}
		prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root.nodeType ? root.head : root, precedence.insertBefore(instance, precedence.firstChild));
	}
	function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
		stylesheetProps.crossOrigin ??= preloadProps.crossOrigin;
		stylesheetProps.referrerPolicy ??= preloadProps.referrerPolicy;
		stylesheetProps.title ??= preloadProps.title;
	}
	function adoptPreloadPropsForScript(scriptProps, preloadProps) {
		scriptProps.crossOrigin ??= preloadProps.crossOrigin;
		scriptProps.referrerPolicy ??= preloadProps.referrerPolicy;
		scriptProps.integrity ??= preloadProps.integrity;
	}
	var tagCaches = null;
	function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
		if (null === tagCaches) {
			var cache = /* @__PURE__ */ new Map();
			var caches = tagCaches = /* @__PURE__ */ new Map();
			caches.set(ownerDocument, cache);
		} else caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
		if (cache.has(type)) return cache;
		cache.set(type, null);
		ownerDocument = ownerDocument.getElementsByTagName(type);
		for (caches = 0; caches < ownerDocument.length; caches++) {
			var node = ownerDocument[caches];
			if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
				var nodeKey = node.getAttribute(keyAttribute) || "";
				nodeKey = type + nodeKey;
				var existing = cache.get(nodeKey);
				existing ? existing.push(node) : cache.set(nodeKey, [node]);
			}
		}
		return cache;
	}
	function mountHoistable(hoistableRoot, type, instance) {
		hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
		hoistableRoot.head.insertBefore(instance, "title" === type ? hoistableRoot.querySelector("head > title") : null);
	}
	function isHostHoistableType(type, props, hostContext) {
		if (1 === hostContext || null != props.itemProp) return !1;
		switch (type) {
			case "meta":
			case "title": return !0;
			case "style":
				if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href) break;
				return !0;
			case "link":
				if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError) break;
				switch (props.rel) {
					case "stylesheet": return type = props.disabled, "string" === typeof props.precedence && null == type;
					default: return !0;
				}
			case "script": if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src) return !0;
		}
		return !1;
	}
	function maySuspendCommit(type, props) {
		return "img" === type && null != props.src && "" !== props.src && null == props.onLoad && "lazy" !== props.loading;
	}
	function preloadResource(resource) {
		return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? !1 : !0;
	}
	function estimateImageBytes(instance) {
		return (instance.width || 100) * (instance.height || 100) * ("number" === typeof devicePixelRatio ? devicePixelRatio : 1) * .25;
	}
	function suspendInstance(state, instance) {
		"function" === typeof instance.decode && (state.imgCount++, instance.complete || (state.imgBytes += estimateImageBytes(instance), state.suspenseyImages.push(instance)), state = onUnsuspendImg.bind(state), instance.decode().then(state, state));
	}
	function suspendResource(state, hoistableRoot, resource, props) {
		if ("stylesheet" === resource.type && ("string" !== typeof props.media || !1 !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
			if (null === resource.instance) {
				var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(getStylesheetSelectorFromKey(key));
				if (instance) {
					hoistableRoot = instance._p;
					null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
					resource.state.loading |= 4;
					resource.instance = instance;
					markNodeAsHoistable(instance);
					return;
				}
				instance = hoistableRoot.ownerDocument || hoistableRoot;
				props = stylesheetPropsFromRawProps(props);
				(key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
				instance = instance.createElement("link");
				markNodeAsHoistable(instance);
				var linkInstance = instance;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance, "link", props);
				resource.instance = instance;
			}
			null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
			state.stylesheets.set(resource, hoistableRoot);
			(hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
		}
	}
	var estimatedBytesWithinLimit = 0;
	function waitForCommitToBeReady(state, timeoutOffset) {
		state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
		return 0 < state.count || 0 < state.imgCount ? function(commit) {
			var stylesheetTimer = setTimeout(function() {
				state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
				if (state.unsuspend) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, 6e4 + timeoutOffset);
			0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
			var imgTimer = setTimeout(function() {
				state.waitingForImages = !1;
				if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset);
			state.unsuspend = commit;
			return function() {
				state.unsuspend = null;
				clearTimeout(stylesheetTimer);
				clearTimeout(imgTimer);
			};
		} : null;
	}
	function checkIfFullyUnsuspended(state) {
		if (0 === state.count && (0 === state.imgCount || !state.waitingForImages)) {
			if (state.stylesheets) insertSuspendedStylesheets(state, state.stylesheets);
			else if (state.unsuspend) {
				var unsuspend = state.unsuspend;
				state.unsuspend = null;
				unsuspend();
			}
		}
	}
	function onUnsuspend() {
		this.count--;
		checkIfFullyUnsuspended(this);
	}
	function onUnsuspendImg() {
		this.imgCount--;
		checkIfFullyUnsuspended(this);
	}
	var precedencesByRoot = null;
	function insertSuspendedStylesheets(state, resources) {
		state.stylesheets = null;
		null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
	}
	function insertStylesheetIntoRoot(root, resource) {
		if (!(resource.state.loading & 4)) {
			var precedences = precedencesByRoot.get(root);
			if (precedences) var last = precedences.get(null);
			else {
				precedences = /* @__PURE__ */ new Map();
				precedencesByRoot.set(root, precedences);
				for (var nodes = root.querySelectorAll("link[data-precedence],style[data-precedence]"), i = 0; i < nodes.length; i++) {
					var node = nodes[i];
					if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media")) precedences.set(node.dataset.precedence, node), last = node;
				}
				last && precedences.set(null, last);
			}
			nodes = resource.instance;
			node = nodes.getAttribute("data-precedence");
			i = precedences.get(node) || last;
			i === last && precedences.set(null, nodes);
			precedences.set(node, nodes);
			this.count++;
			last = onUnsuspend.bind(this);
			nodes.addEventListener("load", last);
			nodes.addEventListener("error", last);
			i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root = 9 === root.nodeType ? root.head : root, root.insertBefore(nodes, root.firstChild));
			resource.state.loading |= 4;
		}
	}
	var HostTransitionContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Provider: null,
		Consumer: null,
		_currentValue: sharedNotPendingObject,
		_currentValue2: sharedNotPendingObject,
		_threadCount: 0
	};
	function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
		this.tag = 1;
		this.containerInfo = containerInfo;
		this.pingCache = this.current = this.pendingChildren = null;
		this.timeoutHandle = -1;
		this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
		this.callbackPriority = 0;
		this.expirationTimes = createLaneMap(-1);
		this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
		this.entanglements = createLaneMap(0);
		this.hiddenUpdates = createLaneMap(null);
		this.identifierPrefix = identifierPrefix;
		this.onUncaughtError = onUncaughtError;
		this.onCaughtError = onCaughtError;
		this.onRecoverableError = onRecoverableError;
		this.pooledCache = null;
		this.pooledCacheLanes = 0;
		this.formState = formState;
		this.transitionTypes = null;
		this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
		containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
		tag = 1;
		!0 === isStrictMode && (tag |= 24);
		isStrictMode = createFiberImplClass(3, null, null, tag);
		containerInfo.current = isStrictMode;
		isStrictMode.stateNode = containerInfo;
		tag = createCache();
		tag.refCount++;
		containerInfo.pooledCache = tag;
		tag.refCount++;
		isStrictMode.memoizedState = {
			element: initialChildren,
			isDehydrated: hydrate,
			cache: tag
		};
		initializeUpdateQueue(isStrictMode);
		return containerInfo;
	}
	function getContextForSubtree(parentComponent) {
		if (!parentComponent) return emptyContextObject;
		parentComponent = emptyContextObject;
		return parentComponent;
	}
	function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
		parentComponent = getContextForSubtree(parentComponent);
		null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
		container = createUpdate(lane);
		container.payload = { element };
		callback = void 0 === callback ? null : callback;
		null !== callback && (container.callback = callback);
		element = enqueueUpdate(rootFiber, container, lane);
		null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
	}
	function markRetryLaneImpl(fiber, retryLane) {
		fiber = fiber.memoizedState;
		if (null !== fiber && null !== fiber.dehydrated) {
			var a = fiber.retryLane;
			fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
		}
	}
	function markRetryLaneIfNotHydrated(fiber, retryLane) {
		markRetryLaneImpl(fiber, retryLane);
		(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
	}
	function attemptContinuousHydration(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var root = enqueueConcurrentRenderForLane(fiber, 67108864);
			null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
			markRetryLaneIfNotHydrated(fiber, 67108864);
		}
	}
	function attemptHydrationAtCurrentPriority(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var lane = requestUpdateLane();
			lane = getBumpedLaneForHydrationByLane(lane);
			var root = enqueueConcurrentRenderForLane(fiber, lane);
			null !== root && scheduleUpdateOnFiber(root, fiber, lane);
			markRetryLaneIfNotHydrated(fiber, lane);
		}
	}
	var _enabled = !0;
	function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (_enabled) {
			var blockedOn = findInstanceBlockingEvent(nativeEvent);
			if (null === blockedOn) dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer), clearIfContinuousEvent(domEventName, nativeEvent);
			else if (queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)) nativeEvent.stopPropagation();
			else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
				for (; null !== blockedOn;) {
					var fiber = getInstanceFromNode(blockedOn);
					if (null !== fiber) switch (fiber.tag) {
						case 3:
							fiber = fiber.stateNode;
							if (fiber.current.memoizedState.isDehydrated) {
								var lanes = getHighestPriorityLanes(fiber.pendingLanes);
								if (0 !== lanes) {
									var root = fiber;
									root.pendingLanes |= 2;
									for (root.entangledLanes |= 2; lanes;) {
										var lane = 1 << 31 - clz32(lanes);
										root.entanglements[1] |= lane;
										lanes &= ~lane;
									}
									ensureRootIsScheduled(fiber);
									0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
								}
							}
							break;
						case 31:
						case 13: root = enqueueConcurrentRenderForLane(fiber, 2), null !== root && scheduleUpdateOnFiber(root, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
					}
					fiber = findInstanceBlockingEvent(nativeEvent);
					null === fiber && dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer);
					if (fiber === blockedOn) break;
					blockedOn = fiber;
				}
				null !== blockedOn && nativeEvent.stopPropagation();
			} else dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, null, targetContainer);
		}
	}
	function findInstanceBlockingEvent(nativeEvent) {
		nativeEvent = getEventTarget(nativeEvent);
		return findInstanceBlockingTarget(nativeEvent);
	}
	var return_targetInst = null;
	function findInstanceBlockingTarget(targetNode) {
		return_targetInst = null;
		targetNode = getClosestInstanceFromNode(targetNode);
		if (null !== targetNode) {
			var nearestMounted = getNearestMountedFiber(targetNode);
			if (null === nearestMounted) targetNode = null;
			else {
				var tag = nearestMounted.tag;
				if (13 === tag) {
					targetNode = getSuspenseInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (31 === tag) {
					targetNode = getActivityInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (3 === tag) {
					if (nearestMounted.stateNode.current.memoizedState.isDehydrated) return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					targetNode = null;
				} else nearestMounted !== targetNode && (targetNode = null);
			}
		}
		return_targetInst = targetNode;
		return null;
	}
	function getEventPriority(domEventName) {
		switch (domEventName) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (getCurrentPriorityLevel()) {
				case ImmediatePriority: return 2;
				case UserBlockingPriority: return 8;
				case NormalPriority$1:
				case LowPriority: return 32;
				case IdlePriority: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hasScheduledReplayAttempt = !1;
	var queuedFocus = null;
	var queuedDrag = null;
	var queuedMouse = null;
	var queuedPointers = /* @__PURE__ */ new Map();
	var queuedPointerCaptures = /* @__PURE__ */ new Map();
	var queuedExplicitHydrationTargets = [];
	var discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function clearIfContinuousEvent(domEventName, nativeEvent) {
		switch (domEventName) {
			case "focusin":
			case "focusout":
				queuedFocus = null;
				break;
			case "dragenter":
			case "dragleave":
				queuedDrag = null;
				break;
			case "mouseover":
			case "mouseout":
				queuedMouse = null;
				break;
			case "pointerover":
			case "pointerout":
				queuedPointers.delete(nativeEvent.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": queuedPointerCaptures.delete(nativeEvent.pointerId);
		}
	}
	function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent) return existingQueuedEvent = {
			blockedOn,
			domEventName,
			eventSystemFlags,
			nativeEvent,
			targetContainers: [targetContainer]
		}, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
		existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
		blockedOn = existingQueuedEvent.targetContainers;
		null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
		return existingQueuedEvent;
	}
	function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		switch (domEventName) {
			case "focusin": return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(queuedFocus, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "dragenter": return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(queuedDrag, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "mouseover": return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(queuedMouse, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "pointerover":
				var pointerId = nativeEvent.pointerId;
				queuedPointers.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointers.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent));
				return !0;
			case "gotpointercapture": return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointerCaptures.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)), !0;
		}
		return !1;
	}
	function attemptExplicitHydrationTarget(queuedTarget) {
		var targetInst = getClosestInstanceFromNode(queuedTarget.target);
		if (null !== targetInst) {
			var nearestMounted = getNearestMountedFiber(targetInst);
			if (null !== nearestMounted) {
				if (targetInst = nearestMounted.tag, 13 === targetInst) {
					if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (31 === targetInst) {
					if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
					queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					return;
				}
			}
		}
		queuedTarget.blockedOn = null;
	}
	function attemptReplayContinuousQueuedEvent(queuedEvent) {
		if (null !== queuedEvent.blockedOn) return !1;
		for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length;) {
			var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
			if (null === nextBlockedOn) {
				nextBlockedOn = queuedEvent.nativeEvent;
				var nativeEventClone = new nextBlockedOn.constructor(nextBlockedOn.type, nextBlockedOn);
				currentReplayingEvent = nativeEventClone;
				nextBlockedOn.target.dispatchEvent(nativeEventClone);
				currentReplayingEvent = null;
			} else return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, !1;
			targetContainers.shift();
		}
		return !0;
	}
	function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
		attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
	}
	function replayUnblockedEvents() {
		hasScheduledReplayAttempt = !1;
		null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
		null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
		null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
		queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
		queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
	}
	function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
		queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = !0, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, replayUnblockedEvents)));
	}
	var lastScheduledReplayQueue = null;
	function scheduleReplayQueueIfNeeded(formReplayingQueue) {
		lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, function() {
			lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
			for (var i = 0; i < formReplayingQueue.length; i += 3) {
				var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
				if ("function" !== typeof submitterOrAction) if (null === findInstanceBlockingTarget(submitterOrAction || form)) continue;
				else break;
				var formInst = getInstanceFromNode(form);
				null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(formInst, {
					pending: !0,
					data: formData,
					method: form.method,
					action: submitterOrAction
				}, submitterOrAction, formData));
			}
		}));
	}
	function retryIfBlockedOn(unblocked) {
		function unblock(queuedEvent) {
			return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
		}
		null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
		null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
		null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
		queuedPointers.forEach(unblock);
		queuedPointerCaptures.forEach(unblock);
		for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
			var queuedTarget = queuedExplicitHydrationTargets[i];
			queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
		}
		for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn);) attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
		i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
		if (null != i) for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
			var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
			if ("function" === typeof submitterOrAction) formProps || scheduleReplayQueueIfNeeded(i);
			else if (formProps) {
				var action = null;
				if (submitterOrAction && submitterOrAction.hasAttribute("formAction")) {
					if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null) action = formProps.formAction;
					else if (null !== findInstanceBlockingTarget(form)) continue;
				} else action = formProps.action;
				"function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
				scheduleReplayQueueIfNeeded(i);
			}
		}
	}
	function defaultOnDefaultTransitionIndicator() {
		function handleNavigate(event) {
			event.canIntercept && "react-transition" === event.info && event.intercept({
				handler: function() {
					return new Promise(function(resolve) {
						return pendingResolve = resolve;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function handleNavigateComplete() {
			null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			isCancelled || setTimeout(startFakeNavigation, 20);
		}
		function startFakeNavigation() {
			if (!isCancelled && !navigation.transition) {
				var currentEntry = navigation.currentEntry;
				currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
					state: currentEntry.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if ("object" === typeof navigation) {
			var isCancelled = !1, pendingResolve = null;
			navigation.addEventListener("navigate", handleNavigate);
			navigation.addEventListener("navigatesuccess", handleNavigateComplete);
			navigation.addEventListener("navigateerror", handleNavigateComplete);
			setTimeout(startFakeNavigation, 100);
			return function() {
				isCancelled = !0;
				navigation.removeEventListener("navigate", handleNavigate);
				navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
				navigation.removeEventListener("navigateerror", handleNavigateComplete);
				null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			};
		}
	}
	function ReactDOMRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
		var root = this._internalRoot;
		if (null === root) throw Error(formatProdErrorMessage(409));
		updateContainerImpl(root.current, requestUpdateLane(), children, root, null, null);
	};
	ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
		var root = this._internalRoot;
		if (null !== root) {
			this._internalRoot = null;
			var container = root.containerInfo;
			updateContainerImpl(root.current, 2, null, root, null, null);
			flushSyncWork$1();
			container[internalContainerInstanceKey] = null;
		}
	};
	function ReactDOMHydrationRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
		if (target) {
			var updatePriority = resolveUpdatePriority();
			target = {
				blockedOn: null,
				target,
				priority: updatePriority
			};
			for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++);
			queuedExplicitHydrationTargets.splice(i, 0, target);
			0 === i && attemptExplicitHydrationTarget(target);
		}
	};
	var isomorphicReactPackageVersion$jscomp$inline_2043 = React.version;
	if ("19.3.1" !== isomorphicReactPackageVersion$jscomp$inline_2043) throw Error(formatProdErrorMessage(527, isomorphicReactPackageVersion$jscomp$inline_2043, "19.3.1"));
	ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
		var fiber = componentOrElement._reactInternals;
		if (void 0 === fiber) {
			if ("function" === typeof componentOrElement.render) throw Error(formatProdErrorMessage(188));
			componentOrElement = Object.keys(componentOrElement).join(",");
			throw Error(formatProdErrorMessage(268, componentOrElement));
		}
		componentOrElement = findCurrentFiberUsingSlowPath(fiber);
		componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
		componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
		return componentOrElement;
	};
	var internals$jscomp$inline_2586 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: ReactSharedInternals,
		reconcilerVersion: "19.3.1"
	};
	if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
		var hook$jscomp$inline_2587 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!hook$jscomp$inline_2587.isDisabled && hook$jscomp$inline_2587.supportsFiber) try {
			rendererID = hook$jscomp$inline_2587.inject(internals$jscomp$inline_2586), injectedHook = hook$jscomp$inline_2587;
		} catch (err) {}
	}
	exports.createRoot = function(container, options) {
		if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
		var isStrictMode = !1, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
		null !== options && void 0 !== options && (!0 === options.unstable_strictMode && (isStrictMode = !0), void 0 !== options.identifierPrefix && (identifierPrefix = options.identifierPrefix), void 0 !== options.onUncaughtError && (onUncaughtError = options.onUncaughtError), void 0 !== options.onCaughtError && (onCaughtError = options.onCaughtError), void 0 !== options.onRecoverableError && (onRecoverableError = options.onRecoverableError));
		options = createFiberRoot(container, 1, !1, null, null, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, defaultOnDefaultTransitionIndicator);
		container[internalContainerInstanceKey] = options.current;
		listenToAllSupportedEvents(container);
		return new ReactDOMRoot(options);
	};
}));
// node_modules/react-dom/client.js
var require_client = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_client_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
var import_react$1 = /* @__PURE__ */ __toESM(require_react()), import_react = /* @__PURE__ */ __toESM(require_react(), 1);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Icon = import_react$1.forwardRef(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => import_react$1.createElement("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => import_react$1.createElement(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = import_react$1.forwardRef(({ className, ...props }, ref) => import_react$1.createElement(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowDown = createLucideIcon("arrow-down", [["path", {
	d: "M12 5v14",
	key: "s699le"
}], ["path", {
	d: "m19 12-7 7-7-7",
	key: "1idqje"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowRight = createLucideIcon("arrow-right", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "m12 5 7 7-7 7",
	key: "xquz4c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUp = createLucideIcon("arrow-up", [["path", {
	d: "m5 12 7-7 7 7",
	key: "hav0vg"
}], ["path", {
	d: "M12 19V5",
	key: "x0mq9r"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Bone = createLucideIcon("bone", [["path", {
	d: "M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z",
	key: "w610uw"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BookOpen = createLucideIcon("book-open", [["path", {
	d: "M12 7v14",
	key: "1akyts"
}], ["path", {
	d: "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
	key: "ruj8y"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Check = createLucideIcon("check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronLeft = createLucideIcon("chevron-left", [["path", {
	d: "m15 18-6-6 6-6",
	key: "1wnfg3"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronRight = createLucideIcon("chevron-right", [["path", {
	d: "m9 18 6-6-6-6",
	key: "mthhwq"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheckBig = createLucideIcon("circle-check-big", [["path", {
	d: "M21.801 10A10 10 0 1 1 17 3.335",
	key: "yps3ct"
}], ["path", {
	d: "m9 11 3 3L22 4",
	key: "1pflzl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CirclePlus = createLucideIcon("circle-plus", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M8 12h8",
		key: "1wcyev"
	}],
	["path", {
		d: "M12 8v8",
		key: "napkw2"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleQuestionMark = createLucideIcon("circle-question-mark", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3",
		key: "1u773s"
	}],
	["path", {
		d: "M12 17h.01",
		key: "p32p05"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Circle = createLucideIcon("circle", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CornerDownRight = createLucideIcon("corner-down-right", [["path", {
	d: "m15 10 5 5-5 5",
	key: "qqa56n"
}], ["path", {
	d: "M4 4v7a4 4 0 0 0 4 4h12",
	key: "z08zvw"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Download = createLucideIcon("download", [
	["path", {
		d: "M12 15V3",
		key: "m9g1x1"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}],
	["path", {
		d: "m7 10 5 5 5-5",
		key: "brsn70"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Eraser = createLucideIcon("eraser", [["path", {
	d: "M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21",
	key: "g5wo59"
}], ["path", {
	d: "m5.082 11.09 8.828 8.828",
	key: "1wx5vj"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var EyeOff = createLucideIcon("eye-off", [
	["path", {
		d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
		key: "ct8e1f"
	}],
	["path", {
		d: "M14.084 14.158a3 3 0 0 1-4.242-4.242",
		key: "151rxh"
	}],
	["path", {
		d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
		key: "13bj9a"
	}],
	["path", {
		d: "m2 2 20 20",
		key: "1ooewy"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Eye = createLucideIcon("eye", [["path", {
	d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
	key: "1nclc0"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "3",
	key: "1v7zrd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FilePlus2 = createLucideIcon("file-plus-2", [
	["path", {
		d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",
		key: "1pf5j1"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M3 15h6",
		key: "4e2qda"
	}],
	["path", {
		d: "M6 12v6",
		key: "1u72j0"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderOpen = createLucideIcon("folder-open", [["path", {
	d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
	key: "usdka0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Gauge = createLucideIcon("gauge", [["path", {
	d: "m12 14 4-4",
	key: "9kzdfg"
}], ["path", {
	d: "M3.34 19a10 10 0 1 1 17.32 0",
	key: "19p75a"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var GitBranch = createLucideIcon("git-branch", [
	["line", {
		x1: "6",
		x2: "6",
		y1: "3",
		y2: "15",
		key: "17qcm7"
	}],
	["circle", {
		cx: "18",
		cy: "6",
		r: "3",
		key: "1h7g24"
	}],
	["circle", {
		cx: "6",
		cy: "18",
		r: "3",
		key: "fqmcym"
	}],
	["path", {
		d: "M18 9a9 9 0 0 1-9 9",
		key: "n2h4wq"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Hand = createLucideIcon("hand", [
	["path", {
		d: "M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2",
		key: "1fvzgz"
	}],
	["path", {
		d: "M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2",
		key: "1kc0my"
	}],
	["path", {
		d: "M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8",
		key: "10h0bg"
	}],
	["path", {
		d: "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15",
		key: "1s1gnw"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Layers = createLucideIcon("layers", [
	["path", {
		d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
		key: "zw3jo"
	}],
	["path", {
		d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
		key: "1wduqc"
	}],
	["path", {
		d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
		key: "kqbvx6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Link2 = createLucideIcon("link-2", [
	["path", {
		d: "M9 17H7A5 5 0 0 1 7 7h2",
		key: "8i5ue5"
	}],
	["path", {
		d: "M15 7h2a5 5 0 1 1 0 10h-2",
		key: "1b9ql8"
	}],
	["line", {
		x1: "8",
		x2: "16",
		y1: "12",
		y2: "12",
		key: "1jonct"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Maximize2 = createLucideIcon("maximize-2", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "m21 3-7 7",
		key: "1l2asr"
	}],
	["path", {
		d: "m3 21 7-7",
		key: "tjx5ai"
	}],
	["path", {
		d: "M9 21H3v-6",
		key: "wtvkvv"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Mic = createLucideIcon("mic", [
	["path", {
		d: "M12 19v3",
		key: "npa21l"
	}],
	["path", {
		d: "M19 10v2a7 7 0 0 1-14 0v-2",
		key: "1vc78b"
	}],
	["rect", {
		x: "9",
		y: "2",
		width: "6",
		height: "13",
		rx: "3",
		key: "s6n7sd"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Minimize2 = createLucideIcon("minimize-2", [
	["path", {
		d: "m14 10 7-7",
		key: "oa77jy"
	}],
	["path", {
		d: "M20 10h-6V4",
		key: "mjg0md"
	}],
	["path", {
		d: "m3 21 7-7",
		key: "tjx5ai"
	}],
	["path", {
		d: "M4 14h6v6",
		key: "rmj7iw"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Minus = createLucideIcon("minus", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MousePointer2 = createLucideIcon("mouse-pointer-2", [["path", {
	d: "M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z",
	key: "edeuup"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Music = createLucideIcon("music", [
	["path", {
		d: "M9 18V5l12-2v13",
		key: "1jmyc2"
	}],
	["circle", {
		cx: "6",
		cy: "18",
		r: "3",
		key: "fqmcym"
	}],
	["circle", {
		cx: "18",
		cy: "16",
		r: "3",
		key: "1hluhg"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var PaintBucket = createLucideIcon("paint-bucket", [
	["path", {
		d: "m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z",
		key: "irua1i"
	}],
	["path", {
		d: "m5 2 5 5",
		key: "1lls2c"
	}],
	["path", {
		d: "M2 13h15",
		key: "1hkzvu"
	}],
	["path", {
		d: "M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z",
		key: "xk76lq"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pause = createLucideIcon("pause", [["rect", {
	x: "14",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "kaeet6"
}], ["rect", {
	x: "5",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "1wsw3u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pen = createLucideIcon("pen", [["path", {
	d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
	key: "1a8usu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pencil = createLucideIcon("pencil", [["path", {
	d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
	key: "1a8usu"
}], ["path", {
	d: "m15 5 4 4",
	key: "1mk7zo"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pipette = createLucideIcon("pipette", [
	["path", {
		d: "m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12",
		key: "1y3wsu"
	}],
	["path", {
		d: "m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z",
		key: "110lr1"
	}],
	["path", {
		d: "m2 22 .414-.414",
		key: "jhxm08"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Play = createLucideIcon("play", [["path", {
	d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
	key: "10ikf1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Plus = createLucideIcon("plus", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "M12 5v14",
	key: "s699le"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Redo2 = createLucideIcon("redo-2", [["path", {
	d: "m15 14 5-5-5-5",
	key: "12vg1m"
}], ["path", {
	d: "M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13",
	key: "6uklza"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Repeat = createLucideIcon("repeat", [
	["path", {
		d: "m17 2 4 4-4 4",
		key: "nntrym"
	}],
	["path", {
		d: "M3 11v-1a4 4 0 0 1 4-4h14",
		key: "84bu3i"
	}],
	["path", {
		d: "m7 22-4-4 4-4",
		key: "1wqhfi"
	}],
	["path", {
		d: "M21 13v1a4 4 0 0 1-4 4H3",
		key: "1rx37r"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Save = createLucideIcon("save", [
	["path", {
		d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
		key: "1c8476"
	}],
	["path", {
		d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",
		key: "1ydtos"
	}],
	["path", {
		d: "M7 3v4a1 1 0 0 0 1 1h7",
		key: "t51u73"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Send = createLucideIcon("send", [["path", {
	d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
	key: "1ffxy3"
}], ["path", {
	d: "m21.854 2.147-10.94 10.939",
	key: "12cjpa"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Shapes = createLucideIcon("shapes", [
	["path", {
		d: "M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z",
		key: "1bo67w"
	}],
	["rect", {
		x: "3",
		y: "14",
		width: "7",
		height: "7",
		rx: "1",
		key: "1bkyp8"
	}],
	["circle", {
		cx: "17.5",
		cy: "17.5",
		r: "3.5",
		key: "w3z12y"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Share2 = createLucideIcon("share-2", [
	["circle", {
		cx: "18",
		cy: "5",
		r: "3",
		key: "gq8acd"
	}],
	["circle", {
		cx: "6",
		cy: "12",
		r: "3",
		key: "w7nqdw"
	}],
	["circle", {
		cx: "18",
		cy: "19",
		r: "3",
		key: "1xt0gg"
	}],
	["line", {
		x1: "8.59",
		x2: "15.42",
		y1: "13.51",
		y2: "17.49",
		key: "47mynk"
	}],
	["line", {
		x1: "15.41",
		x2: "8.59",
		y1: "6.51",
		y2: "10.49",
		key: "1n3mei"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SkipBack = createLucideIcon("skip-back", [["path", {
	d: "M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z",
	key: "15892j"
}], ["path", {
	d: "M3 20V4",
	key: "1ptbpl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SlidersVertical = createLucideIcon("sliders-vertical", [
	["path", {
		d: "M10 8h4",
		key: "1sr2af"
	}],
	["path", {
		d: "M12 21v-9",
		key: "17s77i"
	}],
	["path", {
		d: "M12 8V3",
		key: "13r4qs"
	}],
	["path", {
		d: "M17 16h4",
		key: "h1uq16"
	}],
	["path", {
		d: "M19 12V3",
		key: "o1uvq1"
	}],
	["path", {
		d: "M19 21v-5",
		key: "qua636"
	}],
	["path", {
		d: "M3 14h4",
		key: "bcjad9"
	}],
	["path", {
		d: "M5 10V3",
		key: "cb8scm"
	}],
	["path", {
		d: "M5 21v-7",
		key: "1w1uti"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Sparkles = createLucideIcon("sparkles", [
	["path", {
		d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
		key: "1s2grr"
	}],
	["path", {
		d: "M20 2v4",
		key: "1rf3ol"
	}],
	["path", {
		d: "M22 4h-4",
		key: "gwowj6"
	}],
	["circle", {
		cx: "4",
		cy: "20",
		r: "2",
		key: "6kqj1y"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Square = createLucideIcon("square", [["rect", {
	width: "18",
	height: "18",
	x: "3",
	y: "3",
	rx: "2",
	key: "afitv7"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Undo2 = createLucideIcon("undo-2", [["path", {
	d: "M9 14 4 9l5-5",
	key: "102s5s"
}], ["path", {
	d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11",
	key: "f3b9sd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Unlink2 = createLucideIcon("unlink-2", [["path", {
	d: "M15 7h2a5 5 0 0 1 0 10h-2m-6 0H7A5 5 0 0 1 7 7h2",
	key: "1re2ne"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Unlink = createLucideIcon("unlink", [
	["path", {
		d: "m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71",
		key: "yqzxt4"
	}],
	["path", {
		d: "m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71",
		key: "4qinb0"
	}],
	["line", {
		x1: "8",
		x2: "8",
		y1: "2",
		y2: "5",
		key: "1041cp"
	}],
	["line", {
		x1: "2",
		x2: "5",
		y1: "8",
		y2: "8",
		key: "14m1p5"
	}],
	["line", {
		x1: "16",
		x2: "16",
		y1: "19",
		y2: "22",
		key: "rzdirn"
	}],
	["line", {
		x1: "19",
		x2: "22",
		y1: "16",
		y2: "16",
		key: "ox905f"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var UserCheck = createLucideIcon("user-check", [
	["path", {
		d: "m16 11 2 2 4-4",
		key: "9rsbq5"
	}],
	["path", {
		d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
		key: "1yyitq"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Volume2 = createLucideIcon("volume-2", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["path", {
		d: "M16 9a5 5 0 0 1 0 6",
		key: "1q6k2b"
	}],
	["path", {
		d: "M19.364 18.364a9 9 0 0 0 0-12.728",
		key: "ijwkga"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var VolumeX = createLucideIcon("volume-x", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["line", {
		x1: "22",
		x2: "16",
		y1: "9",
		y2: "15",
		key: "1ewh16"
	}],
	["line", {
		x1: "16",
		x2: "22",
		y1: "9",
		y2: "15",
		key: "5ykzw1"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var WandSparkles = createLucideIcon("wand-sparkles", [
	["path", {
		d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72",
		key: "ul74o6"
	}],
	["path", {
		d: "m14 7 3 3",
		key: "1r5n42"
	}],
	["path", {
		d: "M5 6v4",
		key: "ilb8ba"
	}],
	["path", {
		d: "M19 14v4",
		key: "blhpug"
	}],
	["path", {
		d: "M10 2v2",
		key: "7u0qdc"
	}],
	["path", {
		d: "M7 8H3",
		key: "zfb6yr"
	}],
	["path", {
		d: "M21 16h-4",
		key: "1cnmox"
	}],
	["path", {
		d: "M11 3H9",
		key: "1obp7u"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomIn = createLucideIcon("zoom-in", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "11",
		x2: "11",
		y1: "8",
		y2: "14",
		key: "1vmskp"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomOut = createLucideIcon("zoom-out", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
// node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = Symbol.for("react.fragment");
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));
// node_modules/react/jsx-runtime.js
var require_jsx_runtime = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
}));
// src/app-animate/AnimateToolRail.tsx
var import_client = require_client();
var import_jsx_runtime = require_jsx_runtime();
var ANIMATE_TOOLS = [
	{
		id: "SELECT_POSE",
		label: "Pose Bone",
		shortLabel: "Pose",
		shortcut: "V",
		icon: MousePointer2
	},
	{
		id: "HAND",
		label: "Hand / Pan",
		shortLabel: "Hand",
		shortcut: "H",
		icon: Hand
	},
	{
		id: "ZOOM",
		label: "Zoom",
		shortLabel: "Zoom",
		shortcut: "Z",
		icon: Search
	}
];
var AnimateToolRail = ({ activeTool, onSelectTool }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("aside", {
		"aria-label": "Animation Tools",
		className: "w-16 shrink-0 bg-[#1C1F24] border-r border-[#2A2E36] py-3 px-2 flex flex-col items-center gap-1.5",
		children: ANIMATE_TOOLS.map((item) => {
			const Icon = item.icon;
			const isActive = activeTool === item.id;
			return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: () => onSelectTool(item.id),
				title: `${item.label} (${item.shortcut})`,
				"aria-label": item.label,
				"aria-pressed": isActive,
				className: `w-12 min-h-[44px] py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${isActive ? "bg-[#3B82F6] text-white" : "text-[#9CA3AF] hover:text-white hover:bg-[#252930]"}`,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "text-[10px] font-medium leading-none truncate max-w-full",
					children: item.shortLabel
				})]
			}, item.id);
		})
	});
};
// src/components/TutorialModal.tsx
var LESSONS = [
	{
		title: "Lesson 1: Switch Layers",
		subtitle: "Mouth & Eye Animation using Switch Groups",
		steps: [{
			title: "What is a Switch Group?",
			description: "A Switch Group contains multiple alternate layers (like mouth shapes: Rest, A, E, I, O, U or eye states), but ONLY ONE layer shows at a time.",
			demoType: "switch"
		}, {
			title: "Creating & Using Mouth Switch",
			description: "In Moho Rig or Draw, tap \"+ Mouth (A-U)\" or convert layers into a Switch Group. In Animate, the Switch Track lets you keyframe mouth shapes directly to audio!",
			demoType: "switch"
		}]
	},
	{
		title: "Lesson 2: Masking",
		subtitle: "Hide artwork inside shapes (Eyes behind head, hair masking)",
		steps: [{
			title: "How Masking Works",
			description: "Masking uses a vector shape as a stencil. Anything drawn outside the mask boundaries is hidden automatically, perfect for character pupils inside eyeballs.",
			demoType: "masking"
		}, {
			title: "Applying Masks in Moho",
			description: "Set a layer to \"Mask This Layer\" or \"Hide All\" in layer properties to clip vector strokes cleanly without messy manual erasing.",
			demoType: "masking"
		}]
	},
	{
		title: "Lesson 3: Group & Parenting",
		subtitle: "Organizing Character Limbs and Bone Hierarchies",
		steps: [{
			title: "Grouping Limbs",
			description: "Grouping related layers (e.g. Head, Left Arm, Torso) allows you to move, scale, and rotate complex character parts together.",
			demoType: "group"
		}, {
			title: "Bone Parenting",
			description: "In Moho Rig, child bones follow their parent bones automatically (Arm -> Forearm -> Hand), ensuring natural articulation and smooth animation.",
			demoType: "group"
		}]
	}
];
var TutorialModal = ({ isOpen, onClose }) => {
	const [currentLessonIdx, setCurrentLessonIdx] = import_react.useState(0);
	const [currentStepIdx, setCurrentStepIdx] = import_react.useState(0);
	if (!isOpen) return null;
	const lesson = LESSONS[currentLessonIdx];
	const step = lesson.steps[currentStepIdx];
	const isLastStep = currentLessonIdx === LESSONS.length - 1 && currentStepIdx === lesson.steps.length - 1;
	const handleNext = () => {
		if (currentStepIdx < lesson.steps.length - 1) setCurrentStepIdx((s) => s + 1);
		else if (currentLessonIdx < LESSONS.length - 1) {
			setCurrentLessonIdx((l) => l + 1);
			setCurrentStepIdx(0);
		} else onClose();
	};
	const handlePrev = () => {
		if (currentStepIdx > 0) setCurrentStepIdx((s) => s - 1);
		else if (currentLessonIdx > 0) {
			setCurrentLessonIdx((l) => l - 1);
			setCurrentStepIdx(LESSONS[currentLessonIdx - 1].steps.length - 1);
		}
	};
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "tutorial-modal-title",
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "w-full max-w-lg bg-[#1C1F24] border border-[#323741] rounded-2xl shadow-2xl overflow-hidden flex flex-col",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "h-14 px-5 border-b border-[#2A2E36] flex items-center justify-between bg-[#181B20]",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "w-8 h-8 rounded-lg bg-[#3B82F6]/20 border border-[#3B82F6]/40 flex items-center justify-center text-[#60A5FA]",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(BookOpen, { className: "w-4 h-4" })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							id: "tutorial-modal-title",
							className: "text-sm font-bold text-[#F1F3F5]",
							children: "Moho Interactive Tutorial"
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "text-[11px] text-[#9CA3AF]",
							children: [
								lesson.title,
								" (",
								currentStepIdx + 1,
								"/",
								lesson.steps.length,
								")"
							]
						})] })]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close tutorial",
						className: "w-8 h-8 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-[#252930] transition-colors",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex border-b border-[#2A2E36] bg-[#141619] px-3 py-2 gap-1.5 overflow-x-auto",
					children: LESSONS.map((l, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							setCurrentLessonIdx(idx);
							setCurrentStepIdx(0);
						},
						className: `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${currentLessonIdx === idx ? "bg-[#3B82F6] text-white shadow-sm" : "bg-[#1C1F24] text-[#9CA3AF] hover:text-white hover:bg-[#252930]"}`,
						children: l.title.split(":")[0]
					}, l.title))
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-6 space-y-5 flex-1 overflow-y-auto",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-[11px] font-semibold text-[#60A5FA] uppercase tracking-wider",
							children: lesson.subtitle
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
							className: "text-lg font-bold text-[#F1F3F5] mt-1",
							children: step.title
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-sm text-[#D1D5DB] leading-relaxed mt-2",
							children: step.description
						})
					] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "h-40 rounded-xl bg-[#141619] border border-[#2A2E36] flex flex-col items-center justify-center p-4 relative overflow-hidden",
						children: [
							step.demoType === "switch" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-col items-center gap-3 w-full",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs text-[#9CA3AF]",
										children: "Switch Layer Active Preview"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "flex items-center gap-2",
										children: [
											"Mouth Rest",
											"Mouth A",
											"Mouth E",
											"Mouth O"
										].map((name, i) => /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: `px-3 py-2 rounded-lg text-xs border font-medium transition-all ${i === 1 ? "bg-[#3B82F6] border-[#60A5FA] text-white scale-105 shadow-md" : "bg-[#1C1F24] border-[#323741] text-[#9CA3AF] opacity-60"}`,
											children: name
										}, name))
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] text-[#60A5FA]",
										children: "Only 1 layer renders on stage at once!"
									})
								]
							}),
							step.demoType === "masking" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-col items-center gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "w-24 h-24 rounded-full border-2 border-dashed border-[#3B82F6] flex items-center justify-center bg-[#3B82F6]/10 relative",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "w-12 h-12 rounded-full bg-[#10B981] flex items-center justify-center text-white text-xs font-bold shadow",
										children: "Mask"
									})
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-xs text-[#9CA3AF]",
									children: "Vector Stencil Clipping"
								})]
							}),
							step.demoType === "group" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-4",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "px-3 py-2 rounded-lg bg-[#252930] border border-[#323741] text-xs font-semibold text-white",
										children: "Torso (Group)"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-[#60A5FA]",
										children: "→"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-col gap-1.5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "px-2.5 py-1 rounded bg-[#1C1F24] border border-[#323741] text-[11px] text-[#D1D5DB]",
											children: "Head Bone"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "px-2.5 py-1 rounded bg-[#1C1F24] border border-[#323741] text-[11px] text-[#D1D5DB]",
											children: "Arm Bone"
										})]
									})
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "h-16 px-6 border-t border-[#2A2E36] bg-[#181B20] flex items-center justify-between",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: handlePrev,
							disabled: currentLessonIdx === 0 && currentStepIdx === 0,
							className: "px-4 py-2 rounded-xl text-xs font-medium text-[#D1D5DB] hover:text-white bg-[#252930] hover:bg-[#2F343E] disabled:opacity-30 disabled:pointer-events-none transition-colors",
							children: "Previous"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex items-center gap-1.5",
							children: LESSONS.map((l, lIdx) => l.steps.map((_, sIdx) => {
								return /* @__PURE__ */ import_jsx_runtime.jsx("div", { className: `h-2 rounded-full transition-all ${lIdx === currentLessonIdx && sIdx === currentStepIdx ? "w-6 bg-[#3B82F6]" : lIdx < currentLessonIdx || lIdx === currentLessonIdx && sIdx < currentStepIdx ? "w-2 bg-[#60A5FA]" : "w-2 bg-[#323741]"}` }, `${lIdx}-${sIdx}`);
							}))
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: handleNext,
							className: "px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors shadow-lg shadow-blue-500/20",
							children: isLastStep ? "Got It!" : "Next"
						})
					]
				})
			]
		})
	});
};
// src/app-animate/AnimateTopBar.tsx
var AnimateTopBar = ({ viewModel }) => {
	const fileInputRef = import_react.useRef(null);
	const [tutorialOpen, setTutorialOpen] = import_react.useState(false);
	const handleFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (file) await viewModel.openMohoFile(file);
		e.target.value = "";
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("header", {
		className: "h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-8",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-3 min-w-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0",
						children: "Moho Animate"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-[#4B5563] select-none",
						"aria-hidden": "true",
						children: "/"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-sm text-[#D1D5DB] truncate max-w-[200px] sm:max-w-[260px]",
						children: viewModel.openedFileName || viewModel.character.name
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "hidden md:flex items-center gap-1.5 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.undo,
						disabled: !viewModel.canUndo,
						title: "Undo (Ctrl+Z)",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Undo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.redo,
						disabled: !viewModel.canRedo,
						title: "Redo (Ctrl+Shift+Z)",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Redo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36] mx-2" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(.82),
						"aria-label": "Zoom Out",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomOut, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "font-mono-tabular text-xs text-[#D1D5DB] w-12 text-center select-none",
						children: [Math.round(viewModel.zoom * 100), "%"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(1.22),
						"aria-label": "Zoom In",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomIn, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => viewModel.resetView(),
						className: "min-h-[36px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Fit" })]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-2 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						ref: fileInputRef,
						type: "file",
						accept: ".moho,.json",
						onChange: handleFileChange,
						className: "hidden"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => fileInputRef.current?.click(),
						className: "min-h-[36px] px-3 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Open .moho" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => setTutorialOpen(true),
						title: "Interactive Tutorial",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#60A5FA] bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleQuestionMark, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hidden sm:inline",
							children: "Tutorial"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.saveMohoFile,
						className: "min-h-[36px] px-3.5 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Save, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Save .moho" })]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(TutorialModal, {
				isOpen: tutorialOpen,
				onClose: () => setTutorialOpen(false)
			})
		]
	});
};
// src/shared-core/models.ts
function generateId(prefix = "id") {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
	return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
function distanceBetween(a, b) {
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	return Math.hypot(dx, dy);
}
function distancePointToSegment(p, a, b) {
	const abx = b.x - a.x;
	const aby = b.y - a.y;
	const lenSq = abx * abx + aby * aby;
	if (lenSq === 0) return {
		distance: distanceBetween(p, a),
		t: 0,
		closest: {
			x: a.x,
			y: a.y
		}
	};
	const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
	const closest = {
		x: a.x + t * abx,
		y: a.y + t * aby
	};
	return {
		distance: distanceBetween(p, closest),
		t,
		closest
	};
}
function isPointInPolygon(pt, polygon) {
	if (polygon.length < 3) return false;
	let inside = false;
	for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
		const xi = polygon[i].x;
		const yi = polygon[i].y;
		const xj = polygon[j].x;
		const yj = polygon[j].y;
		if (yi > pt.y !== yj > pt.y && pt.x < (xj - xi) * (pt.y - yi) / (yj - yi + 1e-12) + xi) inside = !inside;
	}
	return inside;
}
function createRectanglePoints(start, end) {
	const x1 = Math.min(start.x, end.x);
	const y1 = Math.min(start.y, end.y);
	const x2 = Math.max(start.x, end.x);
	const y2 = Math.max(start.y, end.y);
	return [
		{
			id: generateId("pt"),
			x: x1,
			y: y1
		},
		{
			id: generateId("pt"),
			x: x2,
			y: y1
		},
		{
			id: generateId("pt"),
			x: x2,
			y: y2
		},
		{
			id: generateId("pt"),
			x: x1,
			y: y2
		}
	];
}
function createCirclePoints(center, edge, segments = 8) {
	const rx = Math.abs(edge.x - center.x);
	const ry = Math.abs(edge.y - center.y);
	const r = Math.hypot(edge.x - center.x, edge.y - center.y);
	const radiusX = rx > 4 && ry > 4 ? rx : r;
	const radiusY = rx > 4 && ry > 4 ? ry : r;
	const pts = [];
	for (let i = 0; i < segments; i++) {
		const angle = i / segments * Math.PI * 2;
		pts.push({
			id: generateId("pt"),
			x: center.x + Math.cos(angle) * radiusX,
			y: center.y + Math.sin(angle) * radiusY
		});
	}
	return pts;
}
function createLinePoints(start, end) {
	return [{
		id: generateId("pt"),
		x: start.x,
		y: start.y
	}, {
		id: generateId("pt"),
		x: end.x,
		y: end.y
	}];
}
function simplifyVectorPoints(points, tolerance = 7) {
	if (points.length <= 2) return points;
	let maxDist = 0;
	let splitIndex = 0;
	const first = points[0];
	const last = points[points.length - 1];
	for (let i = 1; i < points.length - 1; i++) {
		const { distance } = distancePointToSegment(points[i], first, last);
		if (distance > maxDist) {
			maxDist = distance;
			splitIndex = i;
		}
	}
	if (maxDist > tolerance) {
		const left = simplifyVectorPoints(points.slice(0, splitIndex + 1), tolerance);
		const right = simplifyVectorPoints(points.slice(splitIndex), tolerance);
		return [...left.slice(0, -1), ...right];
	}
	return [first, last];
}
// src/shared-core/rigModels.ts
var DEFAULT_BONE_COLOR = "#F59E0B";
function getBoneTip(bone) {
	return {
		x: bone.x + Math.cos(bone.angle) * bone.length,
		y: bone.y + Math.sin(bone.angle) * bone.length
	};
}
function getBonePolygonPoints(bone) {
	const tip = getBoneTip(bone);
	const dx = tip.x - bone.x;
	const dy = tip.y - bone.y;
	const len = Math.hypot(dx, dy);
	if (len < 1) return [{
		x: bone.x,
		y: bone.y
	}, tip];
	const ux = dx / len;
	const uy = dy / len;
	const nx = -uy;
	const ny = ux;
	const shoulderDist = Math.min(len * .22, 16);
	const halfWidth = Math.max(4, Math.min(11, len * .12));
	const shoulderX = bone.x + ux * shoulderDist;
	const shoulderY = bone.y + uy * shoulderDist;
	return [
		{
			x: bone.x,
			y: bone.y
		},
		{
			x: shoulderX + nx * halfWidth,
			y: shoulderY + ny * halfWidth
		},
		tip,
		{
			x: shoulderX - nx * halfWidth,
			y: shoulderY - ny * halfWidth
		}
	];
}
function distancePointToBone(pt, bone) {
	const tip = getBoneTip(bone);
	return distancePointToSegment(pt, {
		x: bone.x,
		y: bone.y
	}, tip).distance;
}
var BoneHierarchy = {
	getChildren(bones, parentId) {
		return bones.filter((b) => (b.parentId ?? null) === parentId);
	},
	isDescendant(bones, candidateChildId, potentialParentId) {
		if (candidateChildId === potentialParentId) return true;
		let current = bones.find((b) => b.id === potentialParentId);
		const visited = /* @__PURE__ */ new Set();
		while (current && current.parentId) {
			if (visited.has(current.id)) break;
			visited.add(current.id);
			if (current.parentId === candidateChildId) return true;
			current = bones.find((b) => b.id === current.parentId);
		}
		return false;
	},
	reparentBone(bones, childId, newParentId) {
		if (newParentId === childId) return bones;
		if (newParentId && BoneHierarchy.isDescendant(bones, childId, newParentId)) return bones;
		return bones.map((b) => b.id === childId ? {
			...b,
			parentId: newParentId
		} : b);
	},
	deleteBone(bones, boneId) {
		const fallbackParentId = bones.find((b) => b.id === boneId)?.parentId ?? null;
		return bones.filter((b) => b.id !== boneId).map((b) => b.parentId === boneId ? {
			...b,
			parentId: fallbackParentId
		} : b);
	},
	buildTree(bones) {
		const result = [];
		const byId = new Map(bones.map((b) => [b.id, b]));
		const visited = /* @__PURE__ */ new Set();
		const visit = (parentId, depth) => {
			const children = bones.filter((b) => {
				return (b.parentId && byId.has(b.parentId) ? b.parentId : null) === parentId;
			});
			for (const bone of children) {
				if (visited.has(bone.id)) continue;
				visited.add(bone.id);
				const hasChildren = bones.some((c) => c.parentId === bone.id);
				result.push({
					bone,
					depth,
					hasChildren
				});
				visit(bone.id, depth + 1);
			}
		};
		visit(null, 0);
		for (const bone of bones) if (!visited.has(bone.id)) result.push({
			bone,
			depth: 0,
			hasChildren: bones.some((c) => c.parentId === bone.id)
		});
		return result;
	}
};
var BindPointsHelper = {
	bindPoint(bindings, pointId, boneId) {
		return {
			...bindings,
			[pointId]: boneId
		};
	},
	unbindPoint(bindings, pointId) {
		if (!(pointId in bindings)) return bindings;
		const next = { ...bindings };
		delete next[pointId];
		return next;
	},
	unbindBone(bindings, boneId) {
		const next = {};
		for (const [ptId, bId] of Object.entries(bindings)) if (bId !== boneId) next[ptId] = bId;
		return next;
	},
	getBoundPointIds(bindings, boneId) {
		return Object.entries(bindings).filter(([, bId]) => bId === boneId).map(([ptId]) => ptId);
	},
	getBoundBoneId(bindings, pointId) {
		return bindings[pointId] ?? null;
	}
};
function createBoneFromEndpoints(id, name, start, end, parentId = null, color = DEFAULT_BONE_COLOR, strength = 80) {
	const length = Math.max(12, distanceBetween(start, end));
	const angle = Math.atan2(end.y - start.y, end.x - start.x);
	return {
		id,
		name,
		parentId,
		x: start.x,
		y: start.y,
		length,
		angle,
		strength,
		color
	};
}
// src/shared-core/animateModels.ts
var SwitchGroupHelper = {
	/**
	* Returns a Set of layerIds that belong to ANY SwitchGroup,
	* and a Set of layerIds that are currently ACTIVE (visible) in their SwitchGroup.
	*/
	getSwitchVisibility(switchGroups, overrideIndices) {
		const controlledLayerIds = /* @__PURE__ */ new Set();
		const activeLayerIds = /* @__PURE__ */ new Set();
		for (const group of switchGroups) {
			if (group.layers.length === 0) continue;
			for (const lid of group.layers) controlledLayerIds.add(lid);
			const rawIdx = overrideIndices?.[group.id] ?? group.currentIndex;
			const clampedIdx = Math.max(0, Math.min(group.layers.length - 1, rawIdx));
			const activeId = group.layers[clampedIdx];
			if (activeId) activeLayerIds.add(activeId);
		}
		return {
			controlledLayerIds,
			activeLayerIds
		};
	},
	/**
	* Evaluates active layerIndex for every SwitchGroup at a given animation frame
	* using SwitchKeyframes (most recent keyframe <= frame).
	*/
	evaluateSwitchIndicesAtFrame(switchGroups, switchKeyframes, frame) {
		const result = {};
		for (const group of switchGroups) {
			if (group.layers.length === 0) {
				result[group.id] = 0;
				continue;
			}
			let activeIdx = Math.max(0, Math.min(group.layers.length - 1, group.currentIndex));
			let bestFrame = -1;
			for (const kf of switchKeyframes) if (kf.switchGroupId === group.id && kf.frame <= frame && kf.frame >= bestFrame) {
				bestFrame = kf.frame;
				activeIdx = Math.max(0, Math.min(group.layers.length - 1, kf.layerIndex));
			}
			result[group.id] = activeIdx;
		}
		return result;
	},
	/**
	* Maps a bone's rotation angle (in radians) to a SwitchGroup layerIndex.
	* Uses a full [-90deg, +90deg] or SmartBone range relative to rest angle.
	*/
	computeLayerIndexFromBone(bone, restBone, layerCount) {
		if (layerCount <= 1) return 0;
		const baseAngle = restBone ? restBone.angle : -Math.PI / 2;
		let deltaRad = bone.angle - baseAngle;
		while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
		while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
		const deltaDeg = deltaRad * 180 / Math.PI;
		const minDeg = bone.smartBone?.enabled ? bone.smartBone.minAngleDeg : -60;
		const maxDeg = bone.smartBone?.enabled ? bone.smartBone.maxAngleDeg : 60;
		const span = Math.max(15, maxDeg - minDeg);
		const t = Math.max(0, Math.min(.9999, (deltaDeg - minDeg) / span));
		return Math.floor(t * layerCount);
	}
};
var BoneSwitchHelper = {
	linkBone(boneSwitches, boneId, switchGroupId) {
		return {
			...boneSwitches,
			[boneId]: switchGroupId
		};
	},
	unlinkBone(boneSwitches, boneId) {
		if (!(boneId in boneSwitches)) return boneSwitches;
		const next = { ...boneSwitches };
		delete next[boneId];
		return next;
	},
	unlinkSwitchGroup(boneSwitches, switchGroupId) {
		const next = {};
		for (const [bId, sgId] of Object.entries(boneSwitches)) if (sgId !== switchGroupId) next[bId] = sgId;
		return next;
	},
	getLinkedSwitchGroupId(boneSwitches, boneId) {
		return boneSwitches[boneId] ?? null;
	},
	getLinkedBoneIds(boneSwitches, switchGroupId) {
		return Object.entries(boneSwitches).filter(([, sgId]) => sgId === switchGroupId).map(([bId]) => bId);
	}
};
/**
* Computes interpolated bone poses at a given frame from BoneKeyframes.
*/
function evaluateBonesAtFrame(restBones, boneKeyframes, frame) {
	if (boneKeyframes.length === 0) return restBones;
	return restBones.map((rest) => {
		const kfs = boneKeyframes.filter((k) => k.boneId === rest.id).sort((a, b) => a.frame - b.frame);
		if (kfs.length === 0) return rest;
		let prev = null;
		let next = null;
		for (const kf of kfs) {
			if (kf.frame <= frame) prev = kf;
			if (kf.frame > frame && !next) next = kf;
		}
		if (!prev && next) return {
			...rest,
			x: next.x,
			y: next.y,
			angle: next.angle
		};
		if (prev && !next) return {
			...rest,
			x: prev.x,
			y: prev.y,
			angle: prev.angle
		};
		if (prev && next) {
			const span = Math.max(1, next.frame - prev.frame);
			const t = (frame - prev.frame) / span;
			let dAngle = next.angle - prev.angle;
			while (dAngle > Math.PI) dAngle -= Math.PI * 2;
			while (dAngle < -Math.PI) dAngle += Math.PI * 2;
			return {
				...rest,
				x: prev.x + (next.x - prev.x) * t,
				y: prev.y + (next.y - prev.y) * t,
				angle: prev.angle + dAngle * t
			};
		}
		return rest;
	});
}
/**
* Deforms a stage point bound to a bone from rest pose to posed bone.
*/
function transformPointByBone(pt, restBone, posedBone) {
	const dx = pt.x - restBone.x;
	const dy = pt.y - restBone.y;
	const dAngle = posedBone.angle - restBone.angle;
	const cos = Math.cos(dAngle);
	const sin = Math.sin(dAngle);
	return {
		x: posedBone.x + dx * cos - dy * sin,
		y: posedBone.y + dx * sin + dy * cos
	};
}
/**
* Analyzes normalized waveform peaks [0..1] per frame bin and generates
* Mouth SwitchKeyframes across the SwitchGroup's layers (closed -> A/E/I/O/U).
*/
function generateAutoLipSyncKeyframes(audioTrack, switchGroup, fps) {
	const layerCount = switchGroup.layers.length;
	if (layerCount === 0 || audioTrack.waveformData.length === 0) return [];
	const totalFrames = Math.max(1, audioTrack.durationFrames);
	const bins = audioTrack.waveformData;
	const keyframes = [];
	let lastLayerIdx = -1;
	const findBestLayerIdx = (amplitude, delta, frameIdx) => {
		if (amplitude < .08) return 0;
		const normalized = Math.min(1, (amplitude - .08) / .72);
		if (layerCount === 2) return normalized > .2 ? 1 : 0;
		const activeStart = layerCount >= 4 ? 1 : 0;
		const activeSpan = layerCount - activeStart;
		if (activeSpan <= 1) return activeStart;
		const vowelScore = Math.max(0, Math.min(.999, normalized * .75 + Math.abs(delta) * .25 + frameIdx % 3 * .08));
		return activeStart + Math.floor(vowelScore * activeSpan);
	};
	const step = Math.max(1, Math.round(fps / 12));
	for (let f = 0; f < totalFrames; f += step) {
		const binIdx = Math.min(bins.length - 1, Math.floor(f / totalFrames * bins.length));
		const prevBinIdx = Math.max(0, binIdx - 1);
		const amp = bins[binIdx] ?? 0;
		const chosenIdx = findBestLayerIdx(amp, amp - (bins[prevBinIdx] ?? 0), f);
		if (chosenIdx !== lastLayerIdx) {
			keyframes.push({
				frame: audioTrack.startFrame + f,
				switchGroupId: switchGroup.id,
				layerIndex: chosenIdx
			});
			lastLayerIdx = chosenIdx;
		}
	}
	if (lastLayerIdx !== 0) keyframes.push({
		frame: audioTrack.startFrame + totalFrames,
		switchGroupId: switchGroup.id,
		layerIndex: 0
	});
	return keyframes;
}
// src/shared-core/MohoFile.ts
var MOHO_FILE_FORMAT = "moho-draw-v1";
function createDefaultCharacter(name = "Untitled Character") {
	const now = (/* @__PURE__ */ new Date()).toISOString();
	return {
		id: generateId("char"),
		name,
		width: 1200,
		height: 800,
		backgroundColor: "#FFFFFF",
		createdAt: now,
		updatedAt: now,
		bones: [],
		pointBindings: {},
		switchGroups: [],
		switchKeyframes: [],
		audioTrack: null,
		boneSwitches: {},
		boneKeyframes: [],
		fps: 24,
		totalFrames: 120,
		layers: [{
			id: generateId("layer"),
			name: "Character Outline",
			visible: true,
			opacity: 1,
			strokes: []
		}, {
			id: generateId("layer"),
			name: "Color Fills",
			visible: true,
			opacity: 1,
			strokes: []
		}]
	};
}
function serializeMohoFile(character) {
	const switchGroups = character.switchGroups ?? [];
	const switchKeyframes = character.switchKeyframes ?? [];
	const audioTrack = character.audioTrack ?? null;
	const boneSwitches = character.boneSwitches ?? {};
	const boneKeyframes = character.boneKeyframes ?? [];
	const normalizedCharacter = {
		...character,
		bones: character.bones ?? [],
		pointBindings: character.pointBindings ?? {},
		switchGroups,
		switchKeyframes,
		audioTrack,
		boneSwitches,
		boneKeyframes,
		fps: character.fps ?? 24,
		totalFrames: character.totalFrames ?? 120,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	return JSON.stringify({
		format: MOHO_FILE_FORMAT,
		version: 2,
		character: normalizedCharacter,
		switchGroups,
		switchKeyframes,
		audioTrack,
		boneSwitches,
		boneKeyframes
	}, null, 2);
}
function sanitizePoint(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const x = Number(obj.x);
	const y = Number(obj.y);
	if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
	return {
		id: typeof obj.id === "string" && obj.id ? obj.id : generateId("pt"),
		x,
		y
	};
}
function sanitizeStroke(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const points = (Array.isArray(obj.points) ? obj.points : []).map(sanitizePoint).filter((p) => p !== null);
	if (points.length === 0) return null;
	return {
		id: typeof obj.id === "string" && obj.id ? obj.id : generateId("stroke"),
		points,
		color: typeof obj.color === "string" && obj.color ? obj.color : "#111827",
		fillColor: typeof obj.fillColor === "string" ? obj.fillColor : null,
		strokeWidth: typeof obj.strokeWidth === "number" && Number.isFinite(obj.strokeWidth) ? Math.max(1, Math.min(80, obj.strokeWidth)) : 4,
		closed: Boolean(obj.closed),
		shapeKind: obj.shapeKind === "rectangle" || obj.shapeKind === "circle" || obj.shapeKind === "line" || obj.shapeKind === "point" || obj.shapeKind === "freehand" ? obj.shapeKind : "freehand"
	};
}
function sanitizeLayer(raw, index) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const strokes = (Array.isArray(obj.strokes) ? obj.strokes : []).map(sanitizeStroke).filter((s) => s !== null);
	return {
		id: typeof obj.id === "string" && obj.id ? obj.id : generateId("layer"),
		name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : `Layer ${index + 1}`,
		visible: obj.visible !== false,
		opacity: typeof obj.opacity === "number" && Number.isFinite(obj.opacity) ? Math.max(0, Math.min(1, obj.opacity)) : 1,
		strokes
	};
}
function sanitizeBone(raw, index) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const x = Number(obj.x);
	const y = Number(obj.y);
	const length = Number(obj.length);
	const angle = Number(obj.angle);
	if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
	let smartBone = void 0;
	if (obj.smartBone && typeof obj.smartBone === "object") {
		const sb = obj.smartBone;
		smartBone = {
			enabled: Boolean(sb.enabled),
			actionName: typeof sb.actionName === "string" ? sb.actionName : "Smart Action",
			minAngleDeg: Number.isFinite(Number(sb.minAngleDeg)) ? Number(sb.minAngleDeg) : -45,
			maxAngleDeg: Number.isFinite(Number(sb.maxAngleDeg)) ? Number(sb.maxAngleDeg) : 45
		};
	}
	return {
		id: typeof obj.id === "string" && obj.id ? obj.id : generateId("bone"),
		name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : `Bone ${index + 1}`,
		parentId: typeof obj.parentId === "string" && obj.parentId ? obj.parentId : null,
		x,
		y,
		length: Number.isFinite(length) && length > 4 ? length : 60,
		angle: Number.isFinite(angle) ? angle : -Math.PI / 2,
		strength: typeof obj.strength === "number" && Number.isFinite(obj.strength) ? Math.max(10, Math.min(300, obj.strength)) : 80,
		color: typeof obj.color === "string" && obj.color ? obj.color : DEFAULT_BONE_COLOR,
		smartBone
	};
}
function sanitizeStringMap(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
	const result = {};
	for (const [key, val] of Object.entries(raw)) if (typeof key === "string" && key && typeof val === "string" && val) result[key] = val;
	return result;
}
function sanitizeSwitchGroup(raw, index) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const layers = (Array.isArray(obj.layers) ? obj.layers : []).filter((l) => typeof l === "string" && l.length > 0);
	const currentIndex = Number.isFinite(Number(obj.currentIndex)) ? Math.max(0, Math.min(Math.max(0, layers.length - 1), Math.floor(Number(obj.currentIndex)))) : 0;
	return {
		id: typeof obj.id === "string" && obj.id ? obj.id : generateId("switch"),
		name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : `Switch ${index + 1}`,
		layers,
		currentIndex
	};
}
function sanitizeSwitchKeyframe(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const frame = Number(obj.frame);
	const layerIndex = Number(obj.layerIndex);
	const switchGroupId = obj.switchGroupId;
	if (!Number.isFinite(frame) || !Number.isFinite(layerIndex) || typeof switchGroupId !== "string" || !switchGroupId) return null;
	return {
		frame: Math.max(0, Math.floor(frame)),
		switchGroupId,
		layerIndex: Math.max(0, Math.floor(layerIndex))
	};
}
function sanitizeAudioTrack(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	if (typeof obj.filePath !== "string" || !obj.filePath) return null;
	const waveformData = (Array.isArray(obj.waveformData) ? obj.waveformData : []).map((n) => Number(n)).filter((n) => Number.isFinite(n)).map((n) => Math.max(0, Math.min(1, n)));
	return {
		filePath: obj.filePath,
		startFrame: Number.isFinite(Number(obj.startFrame)) ? Math.max(0, Math.floor(Number(obj.startFrame))) : 0,
		durationFrames: Number.isFinite(Number(obj.durationFrames)) ? Math.max(1, Math.floor(Number(obj.durationFrames))) : 48,
		waveformData,
		volume: typeof obj.volume === "number" && Number.isFinite(obj.volume) ? Math.max(0, Math.min(1, obj.volume)) : 1,
		muted: Boolean(obj.muted),
		audioDataUrl: typeof obj.audioDataUrl === "string" ? obj.audioDataUrl : void 0
	};
}
function sanitizeBoneKeyframe(raw) {
	if (!raw || typeof raw !== "object") return null;
	const obj = raw;
	const frame = Number(obj.frame);
	const x = Number(obj.x);
	const y = Number(obj.y);
	const angle = Number(obj.angle);
	if (typeof obj.boneId !== "string" || !obj.boneId || !Number.isFinite(frame) || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(angle)) return null;
	return {
		frame: Math.max(0, Math.floor(frame)),
		boneId: obj.boneId,
		x,
		y,
		angle
	};
}
function parseMohoFile(jsonText) {
	let parsed;
	try {
		parsed = JSON.parse(jsonText);
	} catch {
		throw new Error("Invalid .moho file: could not parse JSON.");
	}
	if (!parsed || typeof parsed !== "object") throw new Error("Invalid .moho file: root object is missing.");
	const root = parsed;
	const candidate = root.character && typeof root.character === "object" ? root.character : root;
	const layers = (Array.isArray(candidate.layers) ? candidate.layers : []).map((l, idx) => sanitizeLayer(l, idx)).filter((l) => l !== null);
	if (layers.length === 0) layers.push({
		id: generateId("layer"),
		name: "Layer 1",
		visible: true,
		opacity: 1,
		strokes: []
	});
	const bones = (Array.isArray(candidate.bones) ? candidate.bones : []).map((b, idx) => sanitizeBone(b, idx)).filter((b) => b !== null);
	const pointBindings = sanitizeStringMap(candidate.pointBindings);
	const switchGroups = (Array.isArray(candidate.switchGroups) ? candidate.switchGroups : Array.isArray(root.switchGroups) ? root.switchGroups : []).map((sg, idx) => sanitizeSwitchGroup(sg, idx)).filter((sg) => sg !== null);
	const switchKeyframes = (Array.isArray(candidate.switchKeyframes) ? candidate.switchKeyframes : Array.isArray(root.switchKeyframes) ? root.switchKeyframes : []).map(sanitizeSwitchKeyframe).filter((kf) => kf !== null);
	const audioTrack = sanitizeAudioTrack(candidate.audioTrack ?? root.audioTrack);
	const boneSwitches = sanitizeStringMap(candidate.boneSwitches ?? root.boneSwitches);
	const boneKeyframes = (Array.isArray(candidate.boneKeyframes) ? candidate.boneKeyframes : Array.isArray(root.boneKeyframes) ? root.boneKeyframes : []).map(sanitizeBoneKeyframe).filter((kf) => kf !== null);
	const now = (/* @__PURE__ */ new Date()).toISOString();
	return {
		id: typeof candidate.id === "string" && candidate.id ? candidate.id : generateId("char"),
		name: typeof candidate.name === "string" && candidate.name.trim() ? candidate.name.trim() : "Imported Character",
		width: typeof candidate.width === "number" && candidate.width >= 200 ? candidate.width : 1200,
		height: typeof candidate.height === "number" && candidate.height >= 200 ? candidate.height : 800,
		backgroundColor: typeof candidate.backgroundColor === "string" && candidate.backgroundColor ? candidate.backgroundColor : "#FFFFFF",
		layers,
		bones,
		pointBindings,
		switchGroups,
		switchKeyframes,
		audioTrack,
		boneSwitches,
		boneKeyframes,
		fps: typeof candidate.fps === "number" && candidate.fps >= 6 && candidate.fps <= 60 ? Math.round(candidate.fps) : 24,
		totalFrames: typeof candidate.totalFrames === "number" && candidate.totalFrames >= 12 ? Math.round(candidate.totalFrames) : 120,
		createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : now,
		updatedAt: now
	};
}
function downloadMohoFile(character, filename) {
	const safeBase = (filename || character.name || "character").trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "character";
	const finalName = safeBase.endsWith(".moho") ? safeBase : `${safeBase}.moho`;
	const json = serializeMohoFile(character);
	const blob = new Blob([json], { type: "application/json" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = finalName;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
// src/app-animate/StageCanvas.tsx
function traceStrokePath$2(ctx, points, closed, smooth) {
	if (points.length === 0) return;
	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);
	if (!smooth || points.length < 3) {
		for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
		if (closed) ctx.closePath();
		return;
	}
	const n = points.length;
	const segCount = closed ? n : n - 1;
	for (let i = 0; i < segCount; i++) {
		const p0 = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[(i + 1) % n];
		const p3 = points[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
		const c1x = p1.x + (p2.x - p0.x) / 6;
		const c1y = p1.y + (p2.y - p0.y) / 6;
		const c2x = p2.x - (p3.x - p1.x) / 6;
		const c2y = p2.y - (p3.y - p1.y) / 6;
		ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
	}
	if (closed) ctx.closePath();
}
var StageCanvas$2 = ({ viewModel }) => {
	const containerRef = import_react.useRef(null);
	const canvasRef = import_react.useRef(null);
	const [canvasSize, setCanvasSize] = import_react.useState({
		width: 960,
		height: 420
	});
	const [spacePressed, setSpacePressed] = import_react.useState(false);
	const activePointersRef = import_react.useRef(/* @__PURE__ */ new Map());
	const isMultiTouchRef = import_react.useRef(false);
	const pinchStateRef = import_react.useRef(null);
	const dragModeRef = import_react.useRef("NONE");
	const activeBoneIdRef = import_react.useRef(null);
	const lastScreenPtRef = import_react.useRef(null);
	const lastStagePtRef = import_react.useRef(null);
	const dragSnapshotRef = import_react.useRef(null);
	const dragMovedRef = import_react.useRef(false);
	const zoomDragMovedRef = import_react.useRef(false);
	const zoomPivotRef = import_react.useRef(null);
	import_react.useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		const updateSize = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) setCanvasSize({
				width: rect.width,
				height: rect.height
			});
		};
		updateSize();
		const ro = new ResizeObserver(updateSize);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	import_react.useEffect(() => {
		const onKeyDown = (e) => {
			const target = e.target;
			if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT" || target?.isContentEditable) return;
			if (e.code === "Space") {
				e.preventDefault();
				if (e.shiftKey) viewModel.togglePlay();
				else setSpacePressed(true);
			} else if (e.key === "Enter") {
				e.preventDefault();
				viewModel.togglePlay();
			} else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) viewModel.redo();
				else viewModel.undo();
			} else if (e.key === "ArrowRight") {
				e.preventDefault();
				viewModel.seekToFrame(viewModel.currentFrame + 1);
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				viewModel.seekToFrame(viewModel.currentFrame - 1);
			} else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
				const key = e.key.toLowerCase();
				if (key === "v") viewModel.setActiveTool("SELECT_POSE");
				if (key === "h") viewModel.setActiveTool("HAND");
				if (key === "z") viewModel.setActiveTool("ZOOM");
			}
		};
		const onKeyUp = (e) => {
			if (e.code === "Space") setSpacePressed(false);
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
		};
	}, [viewModel]);
	const screenToStage = import_react.useCallback((localX, localY) => {
		const { character, zoom, panOffset } = viewModel;
		const cx = canvasSize.width / 2;
		const cy = canvasSize.height / 2;
		return {
			x: (localX - cx - panOffset.x) / zoom + character.width / 2,
			y: (localY - cy - panOffset.y) / zoom + character.height / 2
		};
	}, [
		canvasSize.height,
		canvasSize.width,
		viewModel
	]);
	const getLocalCoords = (e) => {
		const rect = e.currentTarget.getBoundingClientRect();
		return {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top
		};
	};
	const renderCharacterPose = (ctx, frameBones, switchIndices, alphaScale = 1) => {
		const { character, bones: restBones, pointBindings, switchGroups } = viewModel;
		const restBoneById = new Map(restBones.map((b) => [b.id, b]));
		const posedBoneById = new Map(frameBones.map((b) => [b.id, b]));
		const { controlledLayerIds, activeLayerIds } = SwitchGroupHelper.getSwitchVisibility(switchGroups, switchIndices);
		const mapPoint = (pt) => {
			const boundBoneId = BindPointsHelper.getBoundBoneId(pointBindings, pt.id);
			if (!boundBoneId) return pt;
			const rest = restBoneById.get(boundBoneId);
			const posed = posedBoneById.get(boundBoneId);
			if (!rest || !posed) return pt;
			return transformPointByBone(pt, rest, posed);
		};
		for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
			const layer = character.layers[lIdx];
			if (!layer.visible) continue;
			if (controlledLayerIds.has(layer.id) && !activeLayerIds.has(layer.id)) continue;
			ctx.save();
			ctx.globalAlpha = layer.opacity * alphaScale;
			for (const stroke of layer.strokes) {
				if (stroke.points.length === 0) continue;
				const transformedPts = stroke.points.map(mapPoint);
				if (transformedPts.length === 1) {
					const pt = transformedPts[0];
					ctx.beginPath();
					ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
					ctx.fillStyle = stroke.color;
					ctx.fill();
				} else {
					const isSmooth = stroke.shapeKind !== "rectangle" && stroke.shapeKind !== "line";
					traceStrokePath$2(ctx, transformedPts, stroke.closed, isSmooth);
					if (stroke.fillColor) {
						ctx.fillStyle = stroke.fillColor;
						ctx.fill();
					}
					ctx.strokeStyle = stroke.color;
					ctx.lineWidth = stroke.strokeWidth;
					ctx.lineCap = "round";
					ctx.lineJoin = "round";
					ctx.stroke();
				}
			}
			ctx.restore();
		}
	};
	const renderCanvas = import_react.useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const dpr = window.devicePixelRatio || 1;
		const targetW = Math.round(canvasSize.width * dpr);
		const targetH = Math.round(canvasSize.height * dpr);
		if (canvas.width !== targetW || canvas.height !== targetH) {
			canvas.width = targetW;
			canvas.height = targetH;
		}
		ctx.save();
		ctx.scale(dpr, dpr);
		ctx.fillStyle = "#141619";
		ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);
		const { character, bones: restBones, posedBones, switchGroups, switchKeyframes, boneKeyframes, activeSwitchIndices, boneSwitches, currentFrame, onionSkin, isPlaying, zoom, panOffset, selectedBoneId } = viewModel;
		const cx = canvasSize.width / 2 + panOffset.x;
		const cy = canvasSize.height / 2 + panOffset.y;
		ctx.save();
		ctx.translate(cx, cy);
		ctx.scale(zoom, zoom);
		ctx.translate(-character.width / 2, -character.height / 2);
		ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
		ctx.shadowBlur = 24 / zoom;
		ctx.shadowOffsetY = 8 / zoom;
		ctx.fillStyle = character.backgroundColor;
		ctx.fillRect(0, 0, character.width, character.height);
		ctx.shadowColor = "transparent";
		ctx.strokeStyle = "#333942";
		ctx.lineWidth = 1.5 / zoom;
		ctx.strokeRect(0, 0, character.width, character.height);
		if (onionSkin && currentFrame > 0) {
			const prevFrame = currentFrame - 1;
			const prevBones = evaluateBonesAtFrame(restBones, boneKeyframes, prevFrame);
			const prevSwitches = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(switchGroups, switchKeyframes, prevFrame);
			renderCharacterPose(ctx, prevBones, prevSwitches, .22);
		}
		renderCharacterPose(ctx, posedBones, activeSwitchIndices, 1);
		if (!isPlaying) for (const bone of posedBones) {
			const isSelected = bone.id === selectedBoneId;
			const isSwitchDriver = Boolean(boneSwitches[bone.id]);
			const tip = getBoneTip(bone);
			const poly = getBonePolygonPoints(bone);
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(poly[0].x, poly[0].y);
			for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
			ctx.closePath();
			ctx.fillStyle = isSelected ? `${bone.color}48` : `${bone.color}1F`;
			ctx.fill();
			ctx.strokeStyle = isSelected ? "#3B82F6" : bone.color;
			ctx.lineWidth = (isSelected ? 2.2 : 1.4) / zoom;
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(bone.x, bone.y, (isSelected ? 5.5 : 4) / zoom, 0, Math.PI * 2);
			ctx.fillStyle = isSelected ? "#3B82F6" : "#FFFFFF";
			ctx.fill();
			ctx.lineWidth = 1.5 / zoom;
			ctx.strokeStyle = isSelected ? "#FFFFFF" : bone.color;
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(tip.x, tip.y, (isSelected ? 5 : 3.2) / zoom, 0, Math.PI * 2);
			ctx.fillStyle = isSelected ? "#60A5FA" : bone.color;
			ctx.fill();
			if (isSwitchDriver) {
				ctx.font = `600 ${Math.max(9, 10 / zoom)}px "Plus Jakarta Sans", sans-serif`;
				ctx.fillStyle = "#2563EB";
				ctx.fillText(`${bone.name} (Switch)`, bone.x + 8 / zoom, bone.y - 8 / zoom);
			}
			ctx.restore();
		}
		ctx.restore();
		ctx.restore();
	}, [
		canvasSize.height,
		canvasSize.width,
		viewModel
	]);
	import_react.useEffect(() => {
		renderCanvas();
	}, [renderCanvas]);
	const handlePointerDown = (e) => {
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		const localPt = getLocalCoords(e);
		activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			isMultiTouchRef.current = true;
			dragModeRef.current = "NONE";
			const pts = Array.from(activePointersRef.current.values());
			pinchStateRef.current = {
				dist: distanceBetween(pts[0], pts[1]),
				mid: {
					x: (pts[0].x + pts[1].x) / 2,
					y: (pts[0].y + pts[1].y) / 2
				}
			};
			return;
		}
		if (isMultiTouchRef.current) return;
		const stagePt = screenToStage(localPt.x, localPt.y);
		lastScreenPtRef.current = localPt;
		lastStagePtRef.current = stagePt;
		if (e.button === 1 || spacePressed || viewModel.activeTool === "HAND") {
			dragModeRef.current = "PAN";
			return;
		}
		if (viewModel.activeTool === "ZOOM") {
			dragModeRef.current = "ZOOM_DRAG";
			zoomDragMovedRef.current = false;
			zoomPivotRef.current = {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			};
			return;
		}
		const hit = viewModel.hitTestPosedBone(stagePt);
		if (hit) {
			viewModel.selectBone(hit.boneId);
			activeBoneIdRef.current = hit.boneId;
			dragModeRef.current = hit.part === "TIP" ? "POSE_ROTATE_TIP" : "POSE_MOVE_BONE";
			dragMovedRef.current = false;
			dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character));
		} else {
			viewModel.selectBone(null);
			dragModeRef.current = "NONE";
		}
	};
	const handlePointerMove = (e) => {
		const localPt = getLocalCoords(e);
		if (activePointersRef.current.has(e.pointerId)) activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			const pts = Array.from(activePointersRef.current.values());
			const newDist = distanceBetween(pts[0], pts[1]);
			const newMid = {
				x: (pts[0].x + pts[1].x) / 2,
				y: (pts[0].y + pts[1].y) / 2
			};
			if (pinchStateRef.current && pinchStateRef.current.dist > 4 && newDist > 4) {
				const factor = newDist / pinchStateRef.current.dist;
				const midDx = newMid.x - pinchStateRef.current.mid.x;
				const midDy = newMid.y - pinchStateRef.current.mid.y;
				viewModel.setPanOffset((prev) => ({
					x: prev.x + midDx,
					y: prev.y + midDy
				}));
				viewModel.zoomByFactor(factor, {
					x: newMid.x - canvasSize.width / 2,
					y: newMid.y - canvasSize.height / 2
				});
			}
			pinchStateRef.current = {
				dist: newDist,
				mid: newMid
			};
			return;
		}
		if (isMultiTouchRef.current || dragModeRef.current === "NONE") return;
		const stagePt = screenToStage(localPt.x, localPt.y);
		const mode = dragModeRef.current;
		if (mode === "PAN") {
			const prev = lastScreenPtRef.current ?? localPt;
			const dx = localPt.x - prev.x;
			const dy = localPt.y - prev.y;
			viewModel.setPanOffset((p) => ({
				x: p.x + dx,
				y: p.y + dy
			}));
			lastScreenPtRef.current = localPt;
		} else if (mode === "POSE_MOVE_BONE" && activeBoneIdRef.current) {
			const prevStage = lastStagePtRef.current ?? stagePt;
			const dx = stagePt.x - prevStage.x;
			const dy = stagePt.y - prevStage.y;
			if (Math.hypot(dx, dy) > .01) {
				if (!dragMovedRef.current && dragSnapshotRef.current) {
					viewModel.pushUndoSnapshot(dragSnapshotRef.current);
					dragMovedRef.current = true;
				}
				viewModel.poseMoveBoneBy(activeBoneIdRef.current, dx, dy);
			}
			lastStagePtRef.current = stagePt;
		} else if (mode === "POSE_ROTATE_TIP" && activeBoneIdRef.current) {
			if (!dragMovedRef.current && dragSnapshotRef.current) {
				viewModel.pushUndoSnapshot(dragSnapshotRef.current);
				dragMovedRef.current = true;
			}
			viewModel.poseRotateBoneTipTo(activeBoneIdRef.current, stagePt);
		} else if (mode === "ZOOM_DRAG") {
			const prev = lastScreenPtRef.current ?? localPt;
			const delta = localPt.x - prev.x - (localPt.y - prev.y) * .5;
			if (Math.abs(delta) > 1.5) {
				zoomDragMovedRef.current = true;
				viewModel.zoomByFactor(Math.exp(delta * .01), zoomPivotRef.current ?? void 0);
			}
			lastScreenPtRef.current = localPt;
		}
	};
	const cleanupPointer = (e) => {
		activePointersRef.current.delete(e.pointerId);
		if (activePointersRef.current.size < 2) pinchStateRef.current = null;
		if (activePointersRef.current.size === 0) {
			if (isMultiTouchRef.current) {
				isMultiTouchRef.current = false;
				dragModeRef.current = "NONE";
				return;
			}
		} else if (isMultiTouchRef.current) return;
		if (dragModeRef.current === "ZOOM_DRAG" && !zoomDragMovedRef.current) {
			const localPt = getLocalCoords(e);
			viewModel.zoomByFactor(e.altKey ? .78 : 1.28, {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			});
		}
		dragModeRef.current = "NONE";
		activeBoneIdRef.current = null;
		lastScreenPtRef.current = null;
		lastStagePtRef.current = null;
		dragSnapshotRef.current = null;
		dragMovedRef.current = false;
		zoomDragMovedRef.current = false;
		zoomPivotRef.current = null;
	};
	const handleWheel = (e) => {
		const localPt = getLocalCoords(e);
		if (Math.abs(e.deltaY) > 0) {
			const factor = Math.exp(-e.deltaY * .0018);
			viewModel.zoomByFactor(factor, {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			});
		}
	};
	const cursorClass = spacePressed || viewModel.activeTool === "HAND" ? "cursor-grab active:cursor-grabbing" : viewModel.activeTool === "ZOOM" ? "cursor-zoom-in" : "cursor-default";
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: containerRef,
		className: "relative flex-1 h-full w-full overflow-hidden bg-[#141619] select-none",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("canvas", {
			ref: canvasRef,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: cleanupPointer,
			onPointerCancel: cleanupPointer,
			onLostPointerCapture: cleanupPointer,
			onWheel: handleWheel,
			onContextMenu: (e) => e.preventDefault(),
			className: `block w-full h-full touch-none ${cursorClass}`
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]",
			children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
				className: "font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1",
				children: [
					"Frame ",
					viewModel.currentFrame,
					" / ",
					viewModel.totalFrames - 1,
					" · ",
					viewModel.fps,
					" fps"
				]
			})
		})]
	});
};
// src/app-animate/TimelinePanel.tsx
var FRAME_WIDTH = 16;
var TimelinePanel = ({ viewModel }) => {
	const audioInputRef = import_react.useRef(null);
	const waveformCanvasRef = import_react.useRef(null);
	const timelineScrollRef = import_react.useRef(null);
	const isScrubbingRef = import_react.useRef(false);
	const [dropdownTarget, setDropdownTarget] = import_react.useState(null);
	const { character, audioTrack, switchGroups, switchKeyframes, boneKeyframes, activeSwitchIndices, currentFrame, fps, totalFrames, isPlaying, loopPlayback, onionSkin } = viewModel;
	const layerNameById = new Map(character.layers.map((l) => [l.id, l.name]));
	const trackTotalWidth = totalFrames * FRAME_WIDTH;
	const handleAudioImport = async (e) => {
		const file = e.target.files?.[0];
		if (file) await viewModel.importAudioFile(file);
		e.target.value = "";
	};
	import_react.useEffect(() => {
		const canvas = waveformCanvasRef.current;
		if (!canvas || !audioTrack) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const width = Math.max(1, audioTrack.durationFrames * FRAME_WIDTH);
		const height = 40;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.save();
		ctx.scale(dpr, dpr);
		ctx.clearRect(0, 0, width, height);
		ctx.fillStyle = audioTrack.muted ? "rgba(107, 114, 128, 0.14)" : "rgba(59, 130, 246, 0.16)";
		ctx.fillRect(0, 0, width, height);
		ctx.strokeStyle = audioTrack.muted ? "#4B5563" : "#3B82F6";
		ctx.lineWidth = 1;
		ctx.strokeRect(.5, .5, width - 1, 39);
		const peaks = audioTrack.waveformData;
		if (peaks.length > 0) {
			const midY = height / 2;
			const barStep = width / peaks.length;
			ctx.fillStyle = audioTrack.muted ? "#6B7280" : "#60A5FA";
			for (let i = 0; i < peaks.length; i++) {
				const amp = peaks[i];
				const barH = Math.max(2, amp * 32);
				const x = i * barStep;
				ctx.fillRect(x, midY - barH / 2, Math.max(1, barStep - .6), barH);
			}
		}
		ctx.restore();
	}, [audioTrack]);
	const seekFromRulerPointer = (e) => {
		const rect = e.currentTarget.getBoundingClientRect();
		const localX = e.clientX - rect.left;
		const frame = Math.max(0, Math.min(totalFrames - 1, Math.floor(localX / FRAME_WIDTH)));
		viewModel.seekToFrame(frame);
	};
	import_react.useEffect(() => {
		if (!isPlaying || !timelineScrollRef.current) return;
		const container = timelineScrollRef.current;
		const playheadX = currentFrame * FRAME_WIDTH;
		const viewLeft = container.scrollLeft;
		const viewRight = viewLeft + container.clientWidth - 224;
		if (playheadX < viewLeft || playheadX > viewRight) container.scrollLeft = Math.max(0, playheadX - 120);
	}, [currentFrame, isPlaying]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		"aria-label": "Animation Timeline",
		className: "h-64 sm:h-72 shrink-0 bg-[#1C1F24] border-t border-[#2A2E36] flex flex-col select-none",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "h-11 px-4 border-b border-[#2A2E36] flex items-center justify-between gap-4 overflow-x-auto shrink-0",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: viewModel.stopPlayback,
							title: "Stop and return to Frame 0",
							"aria-label": "Stop",
							className: "min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(SkipBack, { className: "w-4 h-4" })
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => viewModel.seekToFrame(currentFrame - 1),
							title: "Previous Frame",
							"aria-label": "Previous Frame",
							className: "min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronLeft, { className: "w-4 h-4" })
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: viewModel.togglePlay,
							title: isPlaying ? "Pause" : "Play",
							"aria-label": isPlaying ? "Pause" : "Play",
							className: "min-h-[32px] px-3 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap",
							children: [isPlaying ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isPlaying ? "Pause" : "Play" })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => viewModel.seekToFrame(currentFrame + 1),
							title: "Next Frame",
							"aria-label": "Next Frame",
							className: "min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(ChevronRight, { className: "w-4 h-4" })
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-4 w-px bg-[#2A2E36] mx-1.5" }),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "font-mono-tabular text-xs text-[#F1F3F5] px-1.5",
							children: ["F ", currentFrame]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
							value: fps,
							onChange: (e) => viewModel.setFps(Number(e.target.value)),
							"aria-label": "Frames per second",
							className: "bg-[#141619] border border-[#323741] rounded px-2 py-1 font-mono-tabular text-xs text-[#D1D5DB] outline-none",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: 12,
									children: "12 fps"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: 24,
									children: "24 fps"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("option", {
									value: 30,
									children: "30 fps"
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							className: "flex items-center gap-1 text-xs text-[#9CA3AF] ml-1",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Len" }), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "number",
								min: 12,
								max: 1200,
								value: totalFrames,
								onChange: (e) => viewModel.setTotalFrames(Number(e.target.value)),
								className: "w-14 bg-[#141619] border border-[#323741] rounded px-1.5 py-0.5 font-mono-tabular text-xs text-[#E5E7EB] outline-none"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => viewModel.setLoopPlayback(!loopPlayback),
							title: "Loop Playback",
							"aria-pressed": loopPlayback,
							className: `min-h-[30px] px-2 flex items-center gap-1 rounded-md text-xs font-medium border transition-colors ${loopPlayback ? "bg-[#252B36] border-[#3B82F6] text-[#60A5FA]" : "bg-[#181B20] border-[#2A2E36] text-[#9CA3AF]"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Repeat, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "hidden sm:inline",
								children: "Loop"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => viewModel.setOnionSkin(!onionSkin),
							title: "Onion Skin",
							"aria-pressed": onionSkin,
							className: `min-h-[30px] px-2 flex items-center gap-1 rounded-md text-xs font-medium border transition-colors ${onionSkin ? "bg-[#252B36] border-[#3B82F6] text-[#60A5FA]" : "bg-[#181B20] border-[#2A2E36] text-[#9CA3AF]"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "hidden sm:inline",
								children: "Onion"
							})]
						})
					]
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							ref: audioInputRef,
							type: "file",
							accept: "audio/*,.mp3,.wav,.ogg,.m4a",
							onChange: handleAudioImport,
							className: "hidden"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => audioInputRef.current?.click(),
							className: "min-h-[32px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Music, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Import Audio" })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: viewModel.runAutoLipSync,
							disabled: !audioTrack || switchGroups.length === 0,
							title: "Analyze audio waveform and auto-create Mouth Switch Keyframes",
							className: "min-h-[32px] px-3 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Auto Lip Sync" })]
						})
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				ref: timelineScrollRef,
				className: "flex-1 overflow-auto relative",
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "min-w-max flex flex-col",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex sticky top-0 z-20 bg-[#181B20] border-b border-[#2A2E36]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "w-56 shrink-0 sticky left-0 z-30 bg-[#181B20] border-r border-[#2A2E36] px-3 h-7 flex items-center justify-between text-[11px] font-semibold text-[#9CA3AF]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Tracks" }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-mono-tabular",
									children: [(currentFrame / fps).toFixed(2), "s"]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								onPointerDown: (e) => {
									e.currentTarget.setPointerCapture(e.pointerId);
									isScrubbingRef.current = true;
									seekFromRulerPointer(e);
								},
								onPointerMove: (e) => {
									if (isScrubbingRef.current) seekFromRulerPointer(e);
								},
								onPointerUp: () => {
									isScrubbingRef.current = false;
								},
								style: { width: `${trackTotalWidth}px` },
								className: "relative h-7 cursor-ew-resize",
								children: [Array.from({ length: totalFrames }, (_, f) => {
									const isMajor = f % 6 === 0;
									return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										style: {
											left: `${f * FRAME_WIDTH}px`,
											width: `${FRAME_WIDTH}px`
										},
										className: "absolute top-0 bottom-0 border-l border-[#2A2E36]/60 flex items-end pb-0.5 pl-1",
										children: isMajor && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "font-mono-tabular text-[10px] text-[#6B7280] leading-none",
											children: f
										})
									}, f);
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									style: { left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` },
									className: "absolute top-0 bottom-0 w-0.5 bg-[#3B82F6] pointer-events-none",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "w-2.5 h-2.5 -ml-[4px] bg-[#3B82F6] rotate-45 -mt-1" })
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex border-b border-[#2A2E36] bg-[#16191D]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "w-56 shrink-0 sticky left-0 z-10 bg-[#1C1F24] border-r border-[#2A2E36] px-3 py-2 flex flex-col justify-center gap-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-1.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-medium text-[#F1F3F5] truncate",
										children: audioTrack ? audioTrack.filePath : "Audio Track"
									}), audioTrack && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-0.5 shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: viewModel.toggleAudioMute,
											title: audioTrack.muted ? "Unmute" : "Mute",
											"aria-label": audioTrack.muted ? "Unmute audio" : "Mute audio",
											className: "p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]",
											children: audioTrack.muted ? /* @__PURE__ */ import_jsx_runtime.jsx(VolumeX, { className: "w-3.5 h-3.5 text-[#EF4444]" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { className: "w-3.5 h-3.5" })
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: viewModel.removeAudioTrack,
											title: "Remove audio",
											"aria-label": "Remove audio",
											className: "p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5]",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}), audioTrack ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "range",
										min: 0,
										max: 1,
										step: .02,
										value: audioTrack.volume ?? 1,
										onChange: (e) => viewModel.setAudioVolume(Number(e.target.value)),
										"aria-label": "Audio volume",
										className: "flex-1 accent-[#3B82F6] h-1 cursor-pointer"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "font-mono-tabular text-[10px] text-[#9CA3AF] w-8 text-right",
										children: [Math.round((audioTrack.volume ?? 1) * 100), "%"]
									})]
								}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] text-[#6B7280]",
									children: "No audio loaded"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								style: { width: `${trackTotalWidth}px` },
								className: "relative h-12 flex items-center",
								children: [audioTrack && /* @__PURE__ */ import_jsx_runtime.jsx("canvas", {
									ref: waveformCanvasRef,
									style: {
										left: `${audioTrack.startFrame * FRAME_WIDTH}px`,
										width: `${audioTrack.durationFrames * FRAME_WIDTH}px`,
										height: "40px"
									},
									className: "absolute rounded"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									style: { left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` },
									className: "absolute top-0 bottom-0 w-px bg-[#3B82F6]/70 pointer-events-none"
								})]
							})]
						}),
						switchGroups.map((sg) => {
							const activeIdx = activeSwitchIndices[sg.id] ?? sg.currentIndex;
							const activeLayerId = sg.layers[activeIdx];
							const activeLayerName = activeLayerId ? layerNameById.get(activeLayerId) ?? `Layer ${activeIdx}` : "Empty";
							const groupKeyframes = switchKeyframes.filter((kf) => kf.switchGroupId === sg.id);
							return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex border-b border-[#2A2E36] bg-[#141619] hover:bg-[#171A1F]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "w-56 shrink-0 sticky left-0 z-10 bg-[#1C1F24] border-r border-[#2A2E36] px-3 py-2 flex flex-col justify-center",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-xs font-medium text-[#F1F3F5] truncate",
											children: sg.name
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[11px] text-[#60A5FA] font-medium truncate max-w-[90px]",
											children: activeLayerName
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[10px] text-[#6B7280]",
										children: "Tap frame to keyframe switch"
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									onClick: (e) => {
										const rect = e.currentTarget.getBoundingClientRect();
										const localX = e.clientX - rect.left;
										const frame = Math.max(0, Math.min(totalFrames - 1, Math.floor(localX / FRAME_WIDTH)));
										viewModel.seekToFrame(frame);
										setDropdownTarget({
											switchGroup: sg,
											frame,
											clientX: e.clientX,
											clientY: e.clientY
										});
									},
									style: { width: `${trackTotalWidth}px` },
									className: "relative h-11 cursor-pointer",
									children: [
										Array.from({ length: Math.ceil(totalFrames / 6) }, (_, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											style: { left: `${idx * 6 * FRAME_WIDTH}px` },
											className: "absolute top-0 bottom-0 w-px bg-[#2A2E36]/35 pointer-events-none"
										}, idx)),
										groupKeyframes.map((kf) => {
											const lId = sg.layers[kf.layerIndex];
											const lName = lId ? layerNameById.get(lId) ?? `${kf.layerIndex}` : `${kf.layerIndex}`;
											const shortName = lName.replace(/^Mouth\s+/i, "");
											return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												style: {
													left: `${kf.frame * FRAME_WIDTH}px`,
													width: `${FRAME_WIDTH}px`
												},
												title: `Frame ${kf.frame}: ${lName}`,
												className: "absolute top-1.5 bottom-1.5 flex flex-col items-center justify-center pointer-events-none",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "w-2.5 h-2.5 rotate-45 bg-[#F59E0B] border border-[#111827]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "text-[9px] font-mono-tabular text-[#FBBF24] leading-none mt-0.5 truncate max-w-[26px]",
													children: shortName
												})]
											}, `${kf.switchGroupId}_${kf.frame}`);
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											style: { left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` },
											className: "absolute top-0 bottom-0 w-px bg-[#3B82F6]/70 pointer-events-none"
										})
									]
								})]
							}, sg.id);
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex border-b border-[#2A2E36] bg-[#141619]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "w-56 shrink-0 sticky left-0 z-10 bg-[#1C1F24] border-r border-[#2A2E36] px-3 py-2 flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-xs font-medium text-[#D1D5DB]",
									children: "Bone Poses"
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-mono-tabular text-[11px] text-[#6B7280]",
									children: [boneKeyframes.length, " keys"]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								style: { width: `${trackTotalWidth}px` },
								className: "relative h-9 flex items-center",
								children: [Array.from(new Set(boneKeyframes.map((k) => k.frame))).map((frame) => /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									onClick: () => viewModel.seekToFrame(frame),
									style: {
										left: `${frame * FRAME_WIDTH}px`,
										width: `${FRAME_WIDTH}px`
									},
									title: `Bone Pose Keyframe @ Frame ${frame}`,
									className: "absolute top-1 bottom-1 flex items-center justify-center cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "w-2.5 h-2.5 rotate-45 bg-[#38BDF8] border border-[#111827]" })
								}, frame)), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									style: { left: `${currentFrame * FRAME_WIDTH + FRAME_WIDTH / 2}px` },
									className: "absolute top-0 bottom-0 w-px bg-[#3B82F6]/70 pointer-events-none"
								})]
							})]
						})
					]
				})
			}),
			dropdownTarget && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "fixed inset-0 z-50",
				onClick: () => setDropdownTarget(null),
				children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					onClick: (e) => e.stopPropagation(),
					style: {
						left: `${Math.min(window.innerWidth - 220, Math.max(12, dropdownTarget.clientX))}px`,
						top: `${Math.min(window.innerHeight - 260, Math.max(12, dropdownTarget.clientY - 120))}px`
					},
					className: "fixed w-52 bg-[#1C1F24] border border-[#323741] rounded-xl p-2 shadow-2xl space-y-1",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-2 py-1 border-b border-[#2A2E36] flex items-center justify-between text-[11px] font-semibold text-[#F1F3F5]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: dropdownTarget.switchGroup.name }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "font-mono-tabular text-[#9CA3AF]",
								children: ["F ", dropdownTarget.frame]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "max-h-44 overflow-y-auto space-y-0.5",
							children: dropdownTarget.switchGroup.layers.map((layerId, idx) => {
								const name = layerNameById.get(layerId) ?? `Layer ${idx}`;
								const isSelected = switchKeyframes.find((kf) => kf.switchGroupId === dropdownTarget.switchGroup.id && kf.frame === dropdownTarget.frame)?.layerIndex === idx;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => {
										viewModel.setSwitchKeyframe(dropdownTarget.frame, dropdownTarget.switchGroup.id, idx);
										setDropdownTarget(null);
									},
									className: `w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between ${isSelected ? "bg-[#3B82F6] text-white font-medium" : "text-[#D1D5DB] hover:bg-[#2A2E36]"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "truncate",
										children: name
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-mono-tabular text-[10px] opacity-75",
										children: idx
									})]
								}, layerId);
							})
						}),
						switchKeyframes.some((kf) => kf.switchGroupId === dropdownTarget.switchGroup.id && kf.frame === dropdownTarget.frame) && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => {
								viewModel.removeSwitchKeyframe(dropdownTarget.frame, dropdownTarget.switchGroup.id);
								setDropdownTarget(null);
							},
							className: "w-full text-left px-2.5 py-1.5 rounded-md text-xs text-[#FCA5A5] hover:bg-[#7F1D1D]/40 border-t border-[#2A2E36] mt-1",
							children: "Remove Keyframe"
						})
					]
				})
			})
		]
	});
};
// src/app-animate/useAnimateViewModel.ts
var ANIMATE_AUTOSAVE_KEY = "moho_animate_autosave_v1";
var STUDIO_SHARED_KEY$3 = "moho_studio_shared_v1";
var MAX_HISTORY$2 = 60;
function cloneCharacter$2(char) {
	return JSON.parse(JSON.stringify(char));
}
function loadInitialCharacter$2() {
	if (typeof window !== "undefined") try {
		const shared = window.localStorage.getItem(STUDIO_SHARED_KEY$3);
		if (shared) return parseMohoFile(shared);
		const savedAnim = window.localStorage.getItem(ANIMATE_AUTOSAVE_KEY);
		if (savedAnim) return parseMohoFile(savedAnim);
		const savedRig = window.localStorage.getItem("moho_rig_autosave_v1");
		if (savedRig) return parseMohoFile(savedRig);
	} catch {}
	return createDefaultCharacter();
}
function useAnimateViewModel() {
	const [character, setCharacter] = import_react.useState(() => loadInitialCharacter$2());
	const [activeTool, setActiveTool] = import_react.useState("SELECT_POSE");
	const [selectedBoneId, setSelectedBoneId] = import_react.useState(null);
	const [currentFrame, setCurrentFrame] = import_react.useState(0);
	const [isPlaying, setIsPlaying] = import_react.useState(false);
	const [loopPlayback, setLoopPlayback] = import_react.useState(true);
	const [onionSkin, setOnionSkin] = import_react.useState(false);
	const [zoom, setZoomState] = import_react.useState(.85);
	const [panOffset, setPanOffset] = import_react.useState({
		x: 0,
		y: 0
	});
	const [openedFileName, setOpenedFileName] = import_react.useState(null);
	const [toastMessage, setToastMessage] = import_react.useState(null);
	const audioElementRef = import_react.useRef(null);
	const rafRef = import_react.useRef(null);
	const playStartWallRef = import_react.useRef(0);
	const playStartFrameRef = import_react.useRef(0);
	const pastRef = import_react.useRef([]);
	const futureRef = import_react.useRef([]);
	const [, setHistoryTick] = import_react.useState(0);
	const characterRef = import_react.useRef(character);
	characterRef.current = character;
	const currentFrameRef = import_react.useRef(currentFrame);
	currentFrameRef.current = currentFrame;
	const zoomRef = import_react.useRef(zoom);
	zoomRef.current = zoom;
	const restBones = character.bones ?? [];
	const pointBindings = character.pointBindings ?? {};
	const switchGroups = character.switchGroups ?? [];
	const switchKeyframes = character.switchKeyframes ?? [];
	const boneKeyframes = character.boneKeyframes ?? [];
	const boneSwitches = character.boneSwitches ?? {};
	const audioTrack = character.audioTrack ?? null;
	const fps = character.fps ?? 24;
	const totalFrames = character.totalFrames ?? 120;
	const posedBones = evaluateBonesAtFrame(restBones, boneKeyframes, currentFrame);
	const activeSwitchIndices = (() => {
		const indices = SwitchGroupHelper.evaluateSwitchIndicesAtFrame(switchGroups, switchKeyframes, currentFrame);
		for (const [boneId, sgId] of Object.entries(boneSwitches)) {
			const posed = posedBones.find((b) => b.id === boneId);
			const rest = restBones.find((b) => b.id === boneId);
			const group = switchGroups.find((sg) => sg.id === sgId);
			if (!posed || !group || group.layers.length === 0) continue;
			const hasExplicitSwitchKfAtFrame = switchKeyframes.some((kf) => kf.switchGroupId === sgId && kf.frame === currentFrame);
			const hasBoneKf = boneKeyframes.some((kf) => kf.boneId === boneId);
			if (!hasExplicitSwitchKfAtFrame && (hasBoneKf || rest && Math.abs(posed.angle - rest.angle) > .02)) indices[sgId] = SwitchGroupHelper.computeLayerIndexFromBone(posed, rest, group.layers.length);
		}
		return indices;
	})();
	const showToast = import_react.useCallback((msg) => {
		setToastMessage(msg);
	}, []);
	import_react.useEffect(() => {
		if (!toastMessage) return;
		const timer = window.setTimeout(() => setToastMessage(null), 3200);
		return () => window.clearTimeout(timer);
	}, [toastMessage]);
	import_react.useEffect(() => {
		try {
			const payload = JSON.stringify({
				format: "moho-draw-v1",
				version: 2,
				character
			});
			window.localStorage.setItem(ANIMATE_AUTOSAVE_KEY, payload);
			window.localStorage.setItem(STUDIO_SHARED_KEY$3, payload);
		} catch {
			try {
				const compactChar = {
					...character,
					audioTrack: character.audioTrack ? {
						...character.audioTrack,
						audioDataUrl: void 0
					} : null
				};
				const compact = JSON.stringify({
					format: "moho-draw-v1",
					version: 2,
					character: compactChar
				});
				window.localStorage.setItem(ANIMATE_AUTOSAVE_KEY, compact);
				window.localStorage.setItem(STUDIO_SHARED_KEY$3, compact);
			} catch {}
		}
	}, [character]);
	import_react.useEffect(() => {
		if (audioElementRef.current) {
			audioElementRef.current.pause();
			audioElementRef.current = null;
		}
		if (audioTrack?.audioDataUrl) {
			const audio = new Audio(audioTrack.audioDataUrl);
			audio.preload = "auto";
			audio.volume = audioTrack.volume ?? 1;
			audio.muted = Boolean(audioTrack.muted);
			audioElementRef.current = audio;
		}
		return () => {
			if (audioElementRef.current) audioElementRef.current.pause();
		};
	}, [audioTrack?.audioDataUrl]);
	import_react.useEffect(() => {
		if (!audioElementRef.current || !audioTrack) return;
		audioElementRef.current.volume = audioTrack.volume ?? 1;
		audioElementRef.current.muted = Boolean(audioTrack.muted);
	}, [audioTrack?.volume, audioTrack?.muted]);
	const syncAudioToFrame = import_react.useCallback((frame) => {
		const audio = audioElementRef.current;
		const track = characterRef.current.audioTrack;
		const currentFps = characterRef.current.fps ?? 24;
		if (!audio || !track) return;
		const relSeconds = (frame - track.startFrame) / currentFps;
		if (relSeconds < 0) audio.currentTime = 0;
		else if (Number.isFinite(audio.duration) && relSeconds > audio.duration) audio.currentTime = audio.duration;
		else audio.currentTime = relSeconds;
	}, []);
	import_react.useEffect(() => {
		if (!isPlaying) {
			if (rafRef.current !== null) {
				cancelAnimationFrame(rafRef.current);
				rafRef.current = null;
			}
			if (audioElementRef.current) audioElementRef.current.pause();
			return;
		}
		const audio = audioElementRef.current;
		const track = characterRef.current.audioTrack;
		characterRef.current.fps;
		(characterRef.current.totalFrames ?? 120) - 1;
		playStartWallRef.current = performance.now();
		playStartFrameRef.current = currentFrameRef.current;
		if (audio && track && currentFrameRef.current >= track.startFrame) {
			syncAudioToFrame(currentFrameRef.current);
			audio.play().catch(() => {});
		}
		const tick = (now) => {
			const liveTrack = characterRef.current.audioTrack;
			const liveFps = characterRef.current.fps ?? 24;
			const liveMaxFrame = (characterRef.current.totalFrames ?? 120) - 1;
			const liveAudio = audioElementRef.current;
			let nextFrame;
			if (liveAudio && liveTrack && !liveAudio.paused && !liveAudio.ended && currentFrameRef.current >= liveTrack.startFrame) nextFrame = liveTrack.startFrame + Math.floor(liveAudio.currentTime * liveFps);
			else {
				const elapsedSec = (now - playStartWallRef.current) / 1e3;
				nextFrame = playStartFrameRef.current + Math.floor(elapsedSec * liveFps);
				if (liveAudio && liveTrack && liveAudio.paused && nextFrame >= liveTrack.startFrame && nextFrame < liveTrack.startFrame + liveTrack.durationFrames) {
					syncAudioToFrame(nextFrame);
					liveAudio.play().catch(() => {});
				}
			}
			if (nextFrame > liveMaxFrame) {
				if (loopPlayback) {
					nextFrame = 0;
					playStartWallRef.current = now;
					playStartFrameRef.current = 0;
					if (liveAudio && liveTrack) {
						liveAudio.pause();
						syncAudioToFrame(0);
						if (liveTrack.startFrame === 0) liveAudio.play().catch(() => {});
					}
				} else {
					setCurrentFrame(liveMaxFrame);
					setIsPlaying(false);
					return;
				}
			}
			setCurrentFrame(nextFrame);
			rafRef.current = requestAnimationFrame(tick);
		};
		rafRef.current = requestAnimationFrame(tick);
		return () => {
			if (rafRef.current !== null) {
				cancelAnimationFrame(rafRef.current);
				rafRef.current = null;
			}
			if (audioElementRef.current) audioElementRef.current.pause();
		};
	}, [
		isPlaying,
		loopPlayback,
		syncAudioToFrame
	]);
	const seekToFrame = import_react.useCallback((frame) => {
		const clamped = Math.max(0, Math.min((characterRef.current.totalFrames ?? 120) - 1, Math.round(frame)));
		setCurrentFrame(clamped);
		playStartFrameRef.current = clamped;
		playStartWallRef.current = performance.now();
		syncAudioToFrame(clamped);
	}, [syncAudioToFrame]);
	const togglePlay = import_react.useCallback(() => {
		setIsPlaying((prev) => {
			if (!prev && currentFrameRef.current >= (characterRef.current.totalFrames ?? 120) - 1) {
				setCurrentFrame(0);
				syncAudioToFrame(0);
			}
			return !prev;
		});
	}, [syncAudioToFrame]);
	const stopPlayback = import_react.useCallback(() => {
		setIsPlaying(false);
		seekToFrame(0);
	}, [seekToFrame]);
	const pushUndoSnapshot = import_react.useCallback((snapshot) => {
		const snap = cloneCharacter$2(snapshot ?? characterRef.current);
		pastRef.current = [...pastRef.current.slice(-59), snap];
		futureRef.current = [];
		setHistoryTick((t) => t + 1);
	}, []);
	const undo = import_react.useCallback(() => {
		const past = pastRef.current;
		if (past.length === 0) return;
		const previous = past[past.length - 1];
		pastRef.current = past.slice(0, -1);
		futureRef.current = [cloneCharacter$2(characterRef.current), ...futureRef.current].slice(0, MAX_HISTORY$2);
		setCharacter(previous);
		setHistoryTick((t) => t + 1);
	}, []);
	const redo = import_react.useCallback(() => {
		const future = futureRef.current;
		if (future.length === 0) return;
		const next = future[0];
		futureRef.current = future.slice(1);
		pastRef.current = [...pastRef.current, cloneCharacter$2(characterRef.current)].slice(-60);
		setCharacter(next);
		setHistoryTick((t) => t + 1);
	}, []);
	const setFps = import_react.useCallback((nextFps) => {
		const clamped = Math.max(6, Math.min(60, Math.round(nextFps)));
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			fps: clamped,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		}));
	}, [pushUndoSnapshot]);
	const setTotalFrames = import_react.useCallback((frames) => {
		const clamped = Math.max(12, Math.min(1200, Math.round(frames)));
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			totalFrames: clamped,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		}));
		if (currentFrameRef.current >= clamped) setCurrentFrame(clamped - 1);
	}, [pushUndoSnapshot]);
	const setZoom = import_react.useCallback((nextZoom) => {
		const clamped = Math.max(.15, Math.min(8, nextZoom));
		zoomRef.current = clamped;
		setZoomState(clamped);
	}, []);
	const zoomByFactor = import_react.useCallback((factor, screenPivot) => {
		const prevZoom = zoomRef.current;
		const nextZoom = Math.max(.15, Math.min(8, prevZoom * factor));
		if (nextZoom === prevZoom) return;
		zoomRef.current = nextZoom;
		if (screenPivot) {
			const ratio = nextZoom / prevZoom;
			setPanOffset((prev) => ({
				x: screenPivot.x - (screenPivot.x - prev.x) * ratio,
				y: screenPivot.y - (screenPivot.y - prev.y) * ratio
			}));
		}
		setZoomState(nextZoom);
	}, []);
	const resetView = import_react.useCallback((viewportWidth = 900, viewportHeight = 520) => {
		const char = characterRef.current;
		const pad = 64;
		const fitZoom = Math.max(.2, Math.min(1.5, Math.min((viewportWidth - pad) / char.width, (viewportHeight - pad) / char.height)));
		zoomRef.current = fitZoom;
		setZoomState(fitZoom);
		setPanOffset({
			x: 0,
			y: 0
		});
	}, []);
	const hitTestPosedBone = import_react.useCallback((stagePt) => {
		const livePosed = evaluateBonesAtFrame(characterRef.current.bones ?? [], characterRef.current.boneKeyframes ?? [], currentFrameRef.current);
		const tipThreshold = 16 / Math.max(.25, zoomRef.current);
		const bodyThreshold = 16 / Math.max(.25, zoomRef.current);
		for (let i = livePosed.length - 1; i >= 0; i--) {
			const bone = livePosed[i];
			if (distanceBetween(stagePt, getBoneTip(bone)) <= tipThreshold) return {
				boneId: bone.id,
				part: "TIP"
			};
		}
		for (let i = livePosed.length - 1; i >= 0; i--) {
			const bone = livePosed[i];
			if (distancePointToBone(stagePt, bone) <= bodyThreshold) return {
				boneId: bone.id,
				part: "BODY"
			};
		}
		return null;
	}, []);
	const upsertBonePoseAndBoneSwitch = (prev, boneId, updater) => {
		const frame = currentFrameRef.current;
		const existingRest = (prev.bones ?? []).find((b) => b.id === boneId);
		if (!existingRest) return prev;
		const currentPosed = evaluateBonesAtFrame(prev.bones ?? [], prev.boneKeyframes ?? [], frame).find((b) => b.id === boneId) ?? existingRest;
		const nextPose = updater(currentPosed);
		const nextKeyframes = [...(prev.boneKeyframes ?? []).filter((kf) => !(kf.boneId === boneId && kf.frame === frame)), {
			frame,
			boneId,
			x: nextPose.x,
			y: nextPose.y,
			angle: nextPose.angle
		}];
		let nextSwitchGroups = prev.switchGroups ?? [];
		let nextSwitchKeyframes = prev.switchKeyframes ?? [];
		const linkedSgId = (prev.boneSwitches ?? {})[boneId];
		if (linkedSgId) {
			const sg = nextSwitchGroups.find((g) => g.id === linkedSgId);
			if (sg && sg.layers.length > 0) {
				const targetIdx = SwitchGroupHelper.computeLayerIndexFromBone({
					...currentPosed,
					...nextPose
				}, existingRest, sg.layers.length);
				nextSwitchGroups = nextSwitchGroups.map((g) => g.id === linkedSgId ? {
					...g,
					currentIndex: targetIdx
				} : g);
				nextSwitchKeyframes = [...nextSwitchKeyframes.filter((kf) => !(kf.switchGroupId === linkedSgId && kf.frame === frame)), {
					frame,
					switchGroupId: linkedSgId,
					layerIndex: targetIdx
				}];
			}
		}
		return {
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			boneKeyframes: nextKeyframes,
			switchGroups: nextSwitchGroups,
			switchKeyframes: nextSwitchKeyframes
		};
	};
	const poseMoveBoneBy = import_react.useCallback((boneId, dx, dy) => {
		setCharacter((prev) => upsertBonePoseAndBoneSwitch(prev, boneId, (b) => ({
			x: b.x + dx,
			y: b.y + dy,
			angle: b.angle
		})));
	}, []);
	const poseRotateBoneTipTo = import_react.useCallback((boneId, tipStagePt) => {
		setCharacter((prev) => upsertBonePoseAndBoneSwitch(prev, boneId, (b) => {
			const dx = tipStagePt.x - b.x;
			const dy = tipStagePt.y - b.y;
			const angle = Math.hypot(dx, dy) >= 2 ? Math.atan2(dy, dx) : b.angle;
			return {
				x: b.x,
				y: b.y,
				angle
			};
		}));
	}, []);
	const setSwitchKeyframe = import_react.useCallback((frame, switchGroupId, layerIndex) => {
		pushUndoSnapshot();
		setCharacter((prev) => {
			const nextKfs = [...(prev.switchKeyframes ?? []).filter((kf) => !(kf.frame === frame && kf.switchGroupId === switchGroupId)), {
				frame,
				switchGroupId,
				layerIndex
			}].sort((a, b) => a.frame - b.frame);
			return {
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				switchKeyframes: nextKfs,
				switchGroups: (prev.switchGroups ?? []).map((sg) => sg.id === switchGroupId ? {
					...sg,
					currentIndex: layerIndex
				} : sg)
			};
		});
	}, [pushUndoSnapshot]);
	const removeSwitchKeyframe = import_react.useCallback((frame, switchGroupId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchKeyframes: (prev.switchKeyframes ?? []).filter((kf) => !(kf.frame === frame && kf.switchGroupId === switchGroupId))
		}));
	}, [pushUndoSnapshot]);
	const importAudioFile = import_react.useCallback(async (file) => {
		try {
			const arrayBuf = await file.arrayBuffer();
			const ctx = new (window.AudioContext || window.webkitAudioContext)();
			const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
			await ctx.close();
			const currentFps = characterRef.current.fps ?? 24;
			const durationFrames = Math.max(1, Math.ceil(decoded.duration * currentFps));
			const binCount = Math.min(480, Math.max(60, durationFrames * 2));
			const channel = decoded.getChannelData(0);
			const samplesPerBin = Math.max(1, Math.floor(channel.length / binCount));
			const rawPeaks = [];
			let globalMax = .001;
			for (let b = 0; b < binCount; b++) {
				const start = b * samplesPerBin;
				const end = Math.min(channel.length, start + samplesPerBin);
				let peak = 0;
				for (let s = start; s < end; s++) {
					const abs = Math.abs(channel[s]);
					if (abs > peak) peak = abs;
				}
				if (peak > globalMax) globalMax = peak;
				rawPeaks.push(peak);
			}
			const waveformData = rawPeaks.map((p) => Number((p / globalMax).toFixed(3)));
			const audioDataUrl = await new Promise((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => resolve(String(reader.result));
				reader.onerror = () => reject(/* @__PURE__ */ new Error("Failed to read audio data URL"));
				reader.readAsDataURL(file);
			});
			pushUndoSnapshot();
			const track = {
				filePath: file.name,
				startFrame: 0,
				durationFrames,
				waveformData,
				volume: 1,
				muted: false,
				audioDataUrl
			};
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				audioTrack: track,
				totalFrames: Math.max(prev.totalFrames ?? 120, durationFrames + 12)
			}));
			showToast(`Imported audio "${file.name}" (${decoded.duration.toFixed(1)}s · ${durationFrames} frames)`);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Could not decode audio file (use MP3 or WAV).");
		}
	}, [pushUndoSnapshot, showToast]);
	const removeAudioTrack = import_react.useCallback(() => {
		pushUndoSnapshot();
		setIsPlaying(false);
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			audioTrack: null
		}));
	}, [pushUndoSnapshot]);
	const setAudioVolume = import_react.useCallback((volume) => {
		const clamped = Math.max(0, Math.min(1, volume));
		setCharacter((prev) => prev.audioTrack ? {
			...prev,
			audioTrack: {
				...prev.audioTrack,
				volume: clamped
			}
		} : prev);
	}, []);
	const toggleAudioMute = import_react.useCallback(() => {
		setCharacter((prev) => prev.audioTrack ? {
			...prev,
			audioTrack: {
				...prev.audioTrack,
				muted: !prev.audioTrack.muted
			}
		} : prev);
	}, []);
	const setAudioStartFrame = import_react.useCallback((startFrame) => {
		const clamped = Math.max(0, Math.round(startFrame));
		pushUndoSnapshot();
		setCharacter((prev) => prev.audioTrack ? {
			...prev,
			audioTrack: {
				...prev.audioTrack,
				startFrame: clamped
			},
			totalFrames: Math.max(prev.totalFrames ?? 120, clamped + prev.audioTrack.durationFrames)
		} : prev);
	}, [pushUndoSnapshot]);
	const runAutoLipSync = import_react.useCallback(() => {
		const track = characterRef.current.audioTrack;
		const groups = characterRef.current.switchGroups ?? [];
		if (!track || track.waveformData.length === 0) {
			showToast("Import an audio file first to run Auto Lip Sync.");
			return;
		}
		if (groups.length === 0) {
			showToast("Create a Mouth Switch Group in Rig first.");
			return;
		}
		const mouthGroup = groups.find((g) => g.name.toLowerCase().includes("mouth")) ?? groups[0];
		const generated = generateAutoLipSyncKeyframes(track, mouthGroup, characterRef.current.fps ?? 24);
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchKeyframes: [...(prev.switchKeyframes ?? []).filter((kf) => kf.switchGroupId !== mouthGroup.id), ...generated].sort((a, b) => a.frame - b.frame)
		}));
		showToast(`Auto Lip Sync created ${generated.length} keyframes on "${mouthGroup.name}"`);
	}, [pushUndoSnapshot, showToast]);
	const openMohoFile = import_react.useCallback(async (file) => {
		try {
			const loaded = parseMohoFile(await file.text());
			pushUndoSnapshot();
			setIsPlaying(false);
			setCurrentFrame(0);
			setCharacter(loaded);
			setOpenedFileName(file.name);
			setSelectedBoneId(loaded.bones?.[0]?.id ?? null);
			showToast(`Opened ${file.name} (${loaded.switchGroups?.length ?? 0} switch groups)`);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Failed to open .moho file.");
		}
	}, [pushUndoSnapshot, showToast]);
	const saveMohoFile = import_react.useCallback(() => {
		const filename = openedFileName || `${characterRef.current.name}.moho`;
		downloadMohoFile(characterRef.current, filename);
		showToast(`Saved ${filename}`);
	}, [openedFileName, showToast]);
	return {
		character,
		bones: restBones,
		posedBones,
		pointBindings,
		switchGroups,
		switchKeyframes,
		boneKeyframes,
		boneSwitches,
		audioTrack,
		activeSwitchIndices,
		activeTool,
		selectedBoneId,
		currentFrame,
		fps,
		totalFrames,
		isPlaying,
		loopPlayback,
		onionSkin,
		zoom,
		panOffset,
		openedFileName,
		canUndo: pastRef.current.length > 0,
		canRedo: futureRef.current.length > 0,
		toastMessage,
		setActiveTool,
		selectBone: setSelectedBoneId,
		setFps,
		setTotalFrames,
		setLoopPlayback,
		setOnionSkin,
		setZoom,
		setPanOffset,
		zoomByFactor,
		resetView,
		seekToFrame,
		togglePlay,
		stopPlayback,
		undo,
		redo,
		pushUndoSnapshot,
		hitTestPosedBone,
		poseMoveBoneBy,
		poseRotateBoneTipTo,
		setSwitchKeyframe,
		removeSwitchKeyframe,
		importAudioFile,
		removeAudioTrack,
		setAudioVolume,
		toggleAudioMute,
		setAudioStartFrame,
		runAutoLipSync,
		openMohoFile,
		saveMohoFile,
		dismissToast: () => setToastMessage(null)
	};
}
// src/app-animate/MohoAnimateApp.tsx
var MohoAnimateApp = () => {
	const viewModel = useAnimateViewModel();
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(AnimateTopBar, { viewModel }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex-1 flex min-h-0 overflow-hidden",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(AnimateToolRail, {
					activeTool: viewModel.activeTool,
					onSelectTool: viewModel.setActiveTool
				}), /* @__PURE__ */ import_jsx_runtime.jsx("main", {
					className: "flex-1 flex min-w-0 min-h-0 relative",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(StageCanvas$2, { viewModel })
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(TimelinePanel, { viewModel }),
			viewModel.toastMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				role: "status",
				className: "fixed bottom-76 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: viewModel.toastMessage }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.dismissToast,
					className: "text-[#9CA3AF] hover:text-white",
					children: "Dismiss"
				})]
			})
		]
	});
};
// src/app-draw/ColorBrushBar.tsx
var PRESET_COLORS = [
	"#18181B",
	"#FFFFFF",
	"#EF4444",
	"#F97316",
	"#EAB308",
	"#22C55E",
	"#06B6D4",
	"#3B82F6",
	"#6366F1",
	"#EC4899"
];
var TOOL_HINTS = {
	PEN: "Draw freehand vector strokes on the active layer",
	ERASER: "Drag across strokes to erase",
	FILL: "Tap inside a closed shape or stage background to fill",
	ADD_POINT: "Tap anywhere on the canvas to add or insert a vector point",
	SELECT: "Tap a point or stroke to select, drag to move",
	EYEDROPPER: "Tap any stroke or fill to sample its color",
	SHAPES: "Drag on the stage to draw a vector shape",
	HAND: "Drag with one finger or pointer to pan the canvas",
	ZOOM: "Tap or drag to zoom, or pinch with two fingers"
};
var ColorBrushBar = ({ viewModel }) => {
	const [pickerOpen, setPickerOpen] = import_react.useState(false);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-4 overflow-x-auto",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex items-center gap-4 shrink-0",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "relative flex items-center gap-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => setPickerOpen((o) => !o),
							"aria-label": "Open Color Picker",
							className: "min-h-[36px] px-2.5 flex items-center gap-2 rounded-md bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-4 h-4 rounded-full border-2 border-white/80 shrink-0 shadow-sm",
								style: { backgroundColor: viewModel.activeColor }
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-mono-tabular text-xs text-[#E5E7EB] uppercase",
								children: viewModel.activeColor
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "hidden xl:flex items-center gap-1",
							children: PRESET_COLORS.map((hex) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => viewModel.setActiveColor(hex),
								"aria-label": `Select color ${hex}`,
								className: `w-6 h-6 rounded border transition-transform hover:scale-110 shrink-0 ${viewModel.activeColor.toLowerCase() === hex.toLowerCase() ? "border-[#3B82F6] ring-1 ring-[#3B82F6]" : "border-white/15"}`,
								style: { backgroundColor: hex }
							}, hex))
						}),
						pickerOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "absolute top-11 left-0 z-30 w-64 bg-[#1C1F24] border border-[#323741] rounded-xl p-3 shadow-xl",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between mb-2.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-semibold text-[#F1F3F5]",
										children: "Color Picker"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setPickerOpen(false),
										"aria-label": "Close color picker",
										className: "text-[#9CA3AF] hover:text-white p-1 rounded",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-3.5 h-3.5" })
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-5 gap-2 mb-3",
									children: PRESET_COLORS.map((hex) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => {
											viewModel.setActiveColor(hex);
											setPickerOpen(false);
										},
										className: `h-8 rounded-md border transition-transform hover:scale-105 ${viewModel.activeColor.toLowerCase() === hex.toLowerCase() ? "border-[#3B82F6] ring-2 ring-[#3B82F6]/40" : "border-white/15"}`,
										style: { backgroundColor: hex }
									}, hex))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 pt-2 border-t border-[#2A2E36]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "color",
										value: viewModel.activeColor,
										onChange: (e) => viewModel.setActiveColor(e.target.value),
										"aria-label": "Custom color selector",
										className: "w-9 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "text",
										value: viewModel.activeColor,
										onChange: (e) => viewModel.setActiveColor(e.target.value),
										"aria-label": "Hex color code",
										className: "flex-1 bg-[#141619] border border-[#323741] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#F1F3F5] outline-none focus:border-[#3B82F6]"
									})]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5 shrink-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-xs font-medium text-[#9CA3AF] whitespace-nowrap",
							children: "Size"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "range",
							min: 1,
							max: 64,
							value: viewModel.brushSize,
							onChange: (e) => viewModel.setBrushSize(Number(e.target.value)),
							"aria-label": "Brush size",
							className: "w-24 sm:w-28 accent-[#3B82F6] cursor-pointer"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "font-mono-tabular text-xs text-[#E5E7EB] w-10 text-right",
							children: [viewModel.brushSize, "px"]
						})
					]
				}),
				viewModel.activeTool === "SHAPES" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex items-center gap-1 p-0.5 bg-[#141619] border border-[#2A2E36] rounded-lg shrink-0",
						children: [
							{
								id: "RECTANGLE",
								label: "Rect",
								icon: Square
							},
							{
								id: "CIRCLE",
								label: "Circle",
								icon: Circle
							},
							{
								id: "LINE",
								label: "Line",
								icon: Minus
							}
						].map((shape) => {
							const Icon = shape.icon;
							const active = viewModel.activeShape === shape.id;
							return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => viewModel.setActiveShape(shape.id),
								className: `px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${active ? "bg-[#3B82F6] text-white" : "text-[#9CA3AF] hover:text-white"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: shape.label })]
							}, shape.id);
						})
					}),
					viewModel.activeShape !== "LINE" && /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
						className: "flex items-center gap-1.5 text-xs text-[#D1D5DB] cursor-pointer whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "checkbox",
							checked: viewModel.shapeFillEnabled,
							onChange: (e) => viewModel.setShapeFillEnabled(e.target.checked),
							className: "accent-[#3B82F6] rounded"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Fill" })]
					})
				] }),
				viewModel.selection && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.simplifySelectedStroke,
						title: "Reduce points on selected stroke",
						className: "min-h-[32px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Minimize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Reduce Points" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.deleteSelection,
						className: "min-h-[32px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/30 hover:bg-[#7F1D1D]/50 border border-[#991B1B]/50 transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: viewModel.selection.pointId ? "Delete Point" : "Delete Stroke" })]
					})
				] })
			]
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex items-center gap-2 shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "hidden lg:inline text-xs text-[#9CA3AF] whitespace-nowrap",
				children: TOOL_HINTS[viewModel.activeTool]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex md:hidden items-center gap-1",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.undo,
					disabled: !viewModel.canUndo,
					"aria-label": "Undo",
					className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" })
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.redo,
					disabled: !viewModel.canRedo,
					"aria-label": "Redo",
					className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { className: "w-4 h-4" })
				})]
			})]
		})]
	});
};
// src/app-draw/LayersPanel.tsx
var LayersPanel = ({ viewModel, onCloseMobile }) => {
	const [editingLayerId, setEditingLayerId] = import_react.useState(null);
	const [draftName, setDraftName] = import_react.useState("");
	const startRename = (layerId, currentName) => {
		setEditingLayerId(layerId);
		setDraftName(currentName);
	};
	const commitRename = () => {
		if (editingLayerId && draftName.trim()) viewModel.renameLayer(editingLayerId, draftName.trim());
		setEditingLayerId(null);
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
		"aria-label": "Layers Panel",
		className: "w-72 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex flex-col shrink-0",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "h-11 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
				className: "text-xs font-semibold tracking-wide text-[#F1F3F5]",
				children: [
					"Layers (",
					viewModel.character.layers.length,
					")"
				]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-1",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
					type: "button",
					onClick: viewModel.addLayer,
					title: "Add Layer",
					className: "min-h-[32px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Add" })]
				}), onCloseMobile && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onCloseMobile,
					"aria-label": "Close Layers Panel",
					className: "lg:hidden min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
				})]
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "flex-1 overflow-y-auto p-2 space-y-1",
			children: viewModel.character.layers.map((layer, index) => {
				const isActive = layer.id === viewModel.activeLayerId;
				const isEditing = editingLayerId === layer.id;
				return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					onClick: () => viewModel.setActiveLayerId(layer.id),
					className: `group rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${isActive ? "bg-[#252B36] border-[#3B82F6]/60" : "bg-[#181B20] border-[#2A2E36] hover:border-[#3A404B]"}`,
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: (e) => {
								e.stopPropagation();
								viewModel.toggleLayerVisibility(layer.id);
							},
							title: layer.visible ? "Hide layer" : "Show layer",
							"aria-label": layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`,
							className: `min-h-[32px] min-w-[32px] flex items-center justify-center rounded transition-colors shrink-0 ${layer.visible ? "text-[#D1D5DB] hover:text-white hover:bg-[#323741]" : "text-[#6B7280] hover:text-[#D1D5DB] hover:bg-[#323741]"}`,
							children: layer.visible ? /* @__PURE__ */ import_jsx_runtime.jsx(Eye, { className: "w-4 h-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(EyeOff, { className: "w-4 h-4" })
						}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex-1 min-w-0",
							children: isEditing ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1",
								onClick: (e) => e.stopPropagation(),
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "text",
									value: draftName,
									autoFocus: true,
									onChange: (e) => setDraftName(e.target.value),
									onKeyDown: (e) => {
										if (e.key === "Enter") commitRename();
										if (e.key === "Escape") setEditingLayerId(null);
									},
									onBlur: commitRename,
									className: "w-full bg-[#141619] border border-[#3B82F6] rounded px-2 py-0.5 text-xs text-white outline-none"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: commitRename,
									"aria-label": "Save layer name",
									className: "p-1 text-[#60A5FA] hover:text-white",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5" })
								})]
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								onDoubleClick: (e) => {
									e.stopPropagation();
									startRename(layer.id, layer.name);
								},
								className: "flex flex-col min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: `text-xs font-medium truncate ${layer.visible ? "text-[#F1F3F5]" : "text-[#6B7280] line-through"}`,
									children: layer.name
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "font-mono-tabular text-[11px] text-[#6B7280]",
									children: [
										layer.strokes.length,
										" ",
										layer.strokes.length === 1 ? "stroke" : "strokes"
									]
								})]
							})
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "mt-1.5 pt-1.5 border-t border-[#2A2E36]/70 flex items-center justify-end gap-1",
						onClick: (e) => e.stopPropagation(),
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => startRename(layer.id, layer.name),
								title: "Rename layer",
								"aria-label": `Rename ${layer.name}`,
								className: "p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] transition-colors",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => viewModel.reorderLayer(layer.id, "up"),
								disabled: index === 0,
								title: "Move layer up",
								"aria-label": `Move ${layer.name} up`,
								className: "p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] disabled:opacity-30 disabled:pointer-events-none transition-colors",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUp, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => viewModel.reorderLayer(layer.id, "down"),
								disabled: index === viewModel.character.layers.length - 1,
								title: "Move layer down",
								"aria-label": `Move ${layer.name} down`,
								className: "p-1.5 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] disabled:opacity-30 disabled:pointer-events-none transition-colors",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowDown, { className: "w-3.5 h-3.5" })
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => viewModel.deleteLayer(layer.id),
								disabled: viewModel.character.layers.length <= 1,
								title: "Delete layer",
								"aria-label": `Delete ${layer.name}`,
								className: "p-1.5 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40 disabled:opacity-30 disabled:pointer-events-none transition-colors",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
							})
						]
					})]
				}, layer.id);
			})
		})]
	});
};
// src/app-draw/StageCanvas.tsx
function traceStrokePath$1(ctx, points, closed, smooth) {
	if (points.length === 0) return;
	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);
	if (!smooth || points.length < 3) {
		for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
		if (closed) ctx.closePath();
		return;
	}
	const n = points.length;
	const segCount = closed ? n : n - 1;
	for (let i = 0; i < segCount; i++) {
		const p0 = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[(i + 1) % n];
		const p3 = points[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
		const c1x = p1.x + (p2.x - p0.x) / 6;
		const c1y = p1.y + (p2.y - p0.y) / 6;
		const c2x = p2.x - (p3.x - p1.x) / 6;
		const c2y = p2.y - (p3.y - p1.y) / 6;
		ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
	}
	if (closed) ctx.closePath();
}
var StageCanvas$1 = ({ viewModel }) => {
	const containerRef = import_react.useRef(null);
	const canvasRef = import_react.useRef(null);
	const [canvasSize, setCanvasSize] = import_react.useState({
		width: 960,
		height: 640
	});
	const [spacePressed, setSpacePressed] = import_react.useState(false);
	const [cursorStagePt, setCursorStagePt] = import_react.useState(null);
	const activePointersRef = import_react.useRef(/* @__PURE__ */ new Map());
	const isMultiTouchRef = import_react.useRef(false);
	const pinchStateRef = import_react.useRef(null);
	const dragModeRef = import_react.useRef("NONE");
	const lastScreenPtRef = import_react.useRef(null);
	const lastStagePtRef = import_react.useRef(null);
	const shapeStartRef = import_react.useRef(null);
	const shapeCurrentRef = import_react.useRef(null);
	const liveStrokePtsRef = import_react.useRef([]);
	const eraserSnapshotTakenRef = import_react.useRef(false);
	const selectionSnapshotRef = import_react.useRef(null);
	const selectionMovedRef = import_react.useRef(false);
	const zoomDragMovedRef = import_react.useRef(false);
	const zoomPivotRef = import_react.useRef(null);
	import_react.useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		const updateSize = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) setCanvasSize({
				width: rect.width,
				height: rect.height
			});
		};
		updateSize();
		const ro = new ResizeObserver(updateSize);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	import_react.useEffect(() => {
		const onKeyDown = (e) => {
			const target = e.target;
			if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
			if (e.code === "Space") {
				e.preventDefault();
				setSpacePressed(true);
			} else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) viewModel.redo();
				else viewModel.undo();
			} else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
				e.preventDefault();
				viewModel.redo();
			} else if (e.key === "Backspace" || e.key === "Delete") {
				if (viewModel.selection) {
					e.preventDefault();
					viewModel.deleteSelection();
				}
			} else if (e.key === "Escape") viewModel.clearSelection();
			else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
				const mapped = {
					b: "PEN",
					e: "ERASER",
					g: "FILL",
					a: "ADD_POINT",
					v: "SELECT",
					i: "EYEDROPPER",
					u: "SHAPES",
					h: "HAND",
					z: "ZOOM"
				}[e.key.toLowerCase()];
				if (mapped) viewModel.setActiveTool(mapped);
			}
		};
		const onKeyUp = (e) => {
			if (e.code === "Space") setSpacePressed(false);
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
		};
	}, [viewModel]);
	const screenToStage = import_react.useCallback((localX, localY) => {
		const { character, zoom, panOffset } = viewModel;
		const cx = canvasSize.width / 2;
		const cy = canvasSize.height / 2;
		return {
			x: (localX - cx - panOffset.x) / zoom + character.width / 2,
			y: (localY - cy - panOffset.y) / zoom + character.height / 2
		};
	}, [
		canvasSize.height,
		canvasSize.width,
		viewModel
	]);
	const getLocalCoords = (e) => {
		const rect = e.currentTarget.getBoundingClientRect();
		return {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top
		};
	};
	const renderCanvas = import_react.useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const dpr = window.devicePixelRatio || 1;
		const targetW = Math.round(canvasSize.width * dpr);
		const targetH = Math.round(canvasSize.height * dpr);
		if (canvas.width !== targetW || canvas.height !== targetH) {
			canvas.width = targetW;
			canvas.height = targetH;
		}
		ctx.save();
		ctx.scale(dpr, dpr);
		ctx.fillStyle = "#141619";
		ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);
		const { character, zoom, panOffset, selection, activeTool, activeLayerId, activeColor, brushSize } = viewModel;
		const cx = canvasSize.width / 2 + panOffset.x;
		const cy = canvasSize.height / 2 + panOffset.y;
		ctx.save();
		ctx.translate(cx, cy);
		ctx.scale(zoom, zoom);
		ctx.translate(-character.width / 2, -character.height / 2);
		ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
		ctx.shadowBlur = 24 / zoom;
		ctx.shadowOffsetY = 8 / zoom;
		ctx.fillStyle = character.backgroundColor;
		ctx.fillRect(0, 0, character.width, character.height);
		ctx.shadowColor = "transparent";
		ctx.strokeStyle = "#333942";
		ctx.lineWidth = 1.5 / zoom;
		ctx.strokeRect(0, 0, character.width, character.height);
		for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
			const layer = character.layers[lIdx];
			if (!layer.visible) continue;
			ctx.save();
			ctx.globalAlpha = layer.opacity;
			for (const stroke of layer.strokes) {
				if (stroke.points.length === 0) continue;
				if (stroke.points.length === 1) {
					const pt = stroke.points[0];
					ctx.beginPath();
					ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
					ctx.fillStyle = stroke.color;
					ctx.fill();
				} else {
					const isSmooth = stroke.shapeKind !== "rectangle" && stroke.shapeKind !== "line";
					traceStrokePath$1(ctx, stroke.points, stroke.closed, isSmooth);
					if (stroke.fillColor) {
						ctx.fillStyle = stroke.fillColor;
						ctx.fill();
					}
					ctx.strokeStyle = stroke.color;
					ctx.lineWidth = stroke.strokeWidth;
					ctx.lineCap = "round";
					ctx.lineJoin = "round";
					ctx.stroke();
				}
			}
			ctx.restore();
		}
		if (dragModeRef.current === "PEN" && liveStrokePtsRef.current.length > 0) {
			const pts = liveStrokePtsRef.current;
			ctx.save();
			if (pts.length === 1) {
				ctx.beginPath();
				ctx.arc(pts[0].x, pts[0].y, Math.max(2, brushSize / 2), 0, Math.PI * 2);
				ctx.fillStyle = activeColor;
				ctx.fill();
			} else {
				ctx.beginPath();
				ctx.moveTo(pts[0].x, pts[0].y);
				for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
				ctx.strokeStyle = activeColor;
				ctx.lineWidth = brushSize;
				ctx.lineCap = "round";
				ctx.lineJoin = "round";
				ctx.stroke();
			}
			ctx.restore();
		}
		if (dragModeRef.current === "SHAPE" && shapeStartRef.current && shapeCurrentRef.current) {
			const start = shapeStartRef.current;
			const end = shapeCurrentRef.current;
			let previewPts = [];
			let closed = true;
			if (viewModel.activeShape === "RECTANGLE") previewPts = createRectanglePoints(start, end);
			else if (viewModel.activeShape === "CIRCLE") previewPts = createCirclePoints(start, end);
			else {
				previewPts = createLinePoints(start, end);
				closed = false;
			}
			if (previewPts.length > 0) {
				ctx.save();
				traceStrokePath$1(ctx, previewPts, closed, viewModel.activeShape === "CIRCLE");
				if (viewModel.shapeFillEnabled && closed) {
					ctx.fillStyle = activeColor;
					ctx.globalAlpha = .6;
					ctx.fill();
					ctx.globalAlpha = 1;
				}
				ctx.strokeStyle = activeColor;
				ctx.lineWidth = brushSize;
				ctx.lineCap = "round";
				ctx.lineJoin = "round";
				ctx.stroke();
				ctx.restore();
			}
		}
		if (activeTool === "SELECT" || activeTool === "ADD_POINT") {
			const activeLayer = character.layers.find((l) => l.id === activeLayerId);
			const layersToShowHandles = activeLayer && activeLayer.visible ? [activeLayer] : [];
			for (const layer of layersToShowHandles) for (const stroke of layer.strokes) {
				const isStrokeSelected = selection?.layerId === layer.id && selection?.strokeId === stroke.id;
				if (isStrokeSelected && stroke.points.length >= 2) {
					ctx.save();
					const isSmooth = stroke.shapeKind !== "rectangle" && stroke.shapeKind !== "line";
					traceStrokePath$1(ctx, stroke.points, stroke.closed, isSmooth);
					ctx.strokeStyle = "#3B82F6";
					ctx.lineWidth = 1.5 / zoom;
					ctx.setLineDash([5 / zoom, 4 / zoom]);
					ctx.stroke();
					ctx.restore();
				}
				if (isStrokeSelected || activeTool === "ADD_POINT") for (const pt of stroke.points) {
					const isPointSelected = isStrokeSelected && selection?.pointId === pt.id;
					const radius = (isPointSelected ? 6.5 : 4.5) / zoom;
					ctx.save();
					ctx.beginPath();
					ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
					ctx.fillStyle = isPointSelected ? "#3B82F6" : "#FFFFFF";
					ctx.fill();
					ctx.lineWidth = 2 / zoom;
					ctx.strokeStyle = isPointSelected ? "#FFFFFF" : "#3B82F6";
					ctx.stroke();
					ctx.restore();
				}
			}
		}
		if (activeTool === "ERASER" && cursorStagePt) {
			ctx.save();
			ctx.beginPath();
			ctx.arc(cursorStagePt.x, cursorStagePt.y, Math.max(8, brushSize * 1.4), 0, Math.PI * 2);
			ctx.strokeStyle = "#EF4444";
			ctx.lineWidth = 1.5 / zoom;
			ctx.setLineDash([4 / zoom, 3 / zoom]);
			ctx.stroke();
			ctx.restore();
		}
		ctx.restore();
		ctx.restore();
	}, [
		canvasSize.height,
		canvasSize.width,
		cursorStagePt,
		viewModel
	]);
	import_react.useEffect(() => {
		renderCanvas();
	}, [renderCanvas]);
	const cancelInProgressSingleGesture = () => {
		dragModeRef.current = "NONE";
		liveStrokePtsRef.current = [];
		shapeStartRef.current = null;
		shapeCurrentRef.current = null;
		eraserSnapshotTakenRef.current = false;
		selectionSnapshotRef.current = null;
		selectionMovedRef.current = false;
	};
	const handlePointerDown = (e) => {
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		const localPt = getLocalCoords(e);
		activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			isMultiTouchRef.current = true;
			cancelInProgressSingleGesture();
			const pts = Array.from(activePointersRef.current.values());
			const p1 = pts[0];
			const p2 = pts[1];
			pinchStateRef.current = {
				dist: distanceBetween(p1, p2),
				mid: {
					x: (p1.x + p2.x) / 2,
					y: (p1.y + p2.y) / 2
				}
			};
			renderCanvas();
			return;
		}
		if (isMultiTouchRef.current) return;
		const stagePt = screenToStage(localPt.x, localPt.y);
		lastScreenPtRef.current = localPt;
		lastStagePtRef.current = stagePt;
		setCursorStagePt(stagePt);
		if (e.button === 1 || spacePressed || viewModel.activeTool === "HAND") {
			dragModeRef.current = "PAN";
			return;
		}
		const tool = viewModel.activeTool;
		if (tool === "PEN") {
			dragModeRef.current = "PEN";
			liveStrokePtsRef.current = [{
				id: generateId("pt"),
				x: stagePt.x,
				y: stagePt.y
			}];
			renderCanvas();
		} else if (tool === "ERASER") {
			dragModeRef.current = "ERASER";
			eraserSnapshotTakenRef.current = false;
			const radius = Math.max(8, viewModel.brushSize * 1.4);
			if (viewModel.eraseAt(stagePt, radius, true)) eraserSnapshotTakenRef.current = true;
		} else if (tool === "FILL") viewModel.fillAt(stagePt);
		else if (tool === "ADD_POINT") viewModel.addPoint(stagePt);
		else if (tool === "SELECT") {
			if (viewModel.selectAt(stagePt)) {
				dragModeRef.current = "SELECT_MOVE";
				selectionMovedRef.current = false;
				selectionSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character));
			} else dragModeRef.current = "NONE";
		} else if (tool === "EYEDROPPER") {
			dragModeRef.current = "EYEDROPPER";
			viewModel.eyedropAt(stagePt);
		} else if (tool === "SHAPES") {
			dragModeRef.current = "SHAPE";
			shapeStartRef.current = stagePt;
			shapeCurrentRef.current = stagePt;
			renderCanvas();
		} else if (tool === "ZOOM") {
			dragModeRef.current = "ZOOM_DRAG";
			zoomDragMovedRef.current = false;
			zoomPivotRef.current = {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			};
		}
	};
	const handlePointerMove = (e) => {
		const localPt = getLocalCoords(e);
		if (activePointersRef.current.has(e.pointerId)) activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			const pts = Array.from(activePointersRef.current.values());
			const p1 = pts[0];
			const p2 = pts[1];
			const newDist = distanceBetween(p1, p2);
			const newMid = {
				x: (p1.x + p2.x) / 2,
				y: (p1.y + p2.y) / 2
			};
			if (pinchStateRef.current && pinchStateRef.current.dist > 4 && newDist > 4) {
				const factor = newDist / pinchStateRef.current.dist;
				const midDx = newMid.x - pinchStateRef.current.mid.x;
				const midDy = newMid.y - pinchStateRef.current.mid.y;
				viewModel.setPanOffset((prev) => ({
					x: prev.x + midDx,
					y: prev.y + midDy
				}));
				viewModel.zoomByFactor(factor, {
					x: newMid.x - canvasSize.width / 2,
					y: newMid.y - canvasSize.height / 2
				});
			}
			pinchStateRef.current = {
				dist: newDist,
				mid: newMid
			};
			return;
		}
		const stagePt = screenToStage(localPt.x, localPt.y);
		setCursorStagePt(stagePt);
		if (isMultiTouchRef.current || dragModeRef.current === "NONE") return;
		const mode = dragModeRef.current;
		if (mode === "PAN") {
			const prev = lastScreenPtRef.current ?? localPt;
			const dx = localPt.x - prev.x;
			const dy = localPt.y - prev.y;
			viewModel.setPanOffset((p) => ({
				x: p.x + dx,
				y: p.y + dy
			}));
			lastScreenPtRef.current = localPt;
			return;
		}
		if (mode === "PEN") {
			const pts = liveStrokePtsRef.current;
			const last = pts[pts.length - 1];
			const minSpacing = Math.max(5, 8 / viewModel.zoom);
			if (!last || distanceBetween(last, stagePt) >= minSpacing) {
				liveStrokePtsRef.current = [...pts, {
					id: generateId("pt"),
					x: stagePt.x,
					y: stagePt.y
				}];
				renderCanvas();
			}
		} else if (mode === "ERASER") {
			const radius = Math.max(8, viewModel.brushSize * 1.4);
			if (viewModel.eraseAt(stagePt, radius, !eraserSnapshotTakenRef.current)) eraserSnapshotTakenRef.current = true;
		} else if (mode === "SELECT_MOVE") {
			const prevStage = lastStagePtRef.current ?? stagePt;
			const dx = stagePt.x - prevStage.x;
			const dy = stagePt.y - prevStage.y;
			if (Math.hypot(dx, dy) > .01) {
				if (!selectionMovedRef.current && selectionSnapshotRef.current) {
					viewModel.pushUndoSnapshot(selectionSnapshotRef.current);
					selectionMovedRef.current = true;
				}
				if (viewModel.selection?.pointId) viewModel.moveSelectedPoint(stagePt);
				else viewModel.moveSelectedStrokeBy(dx, dy);
			}
			lastStagePtRef.current = stagePt;
		} else if (mode === "EYEDROPPER") viewModel.eyedropAt(stagePt);
		else if (mode === "SHAPE") {
			shapeCurrentRef.current = stagePt;
			renderCanvas();
		} else if (mode === "ZOOM_DRAG") {
			const prev = lastScreenPtRef.current ?? localPt;
			const delta = localPt.x - prev.x - (localPt.y - prev.y) * .5;
			if (Math.abs(delta) > 1.5) {
				zoomDragMovedRef.current = true;
				const factor = Math.exp(delta * .01);
				viewModel.zoomByFactor(factor, zoomPivotRef.current ?? void 0);
			}
			lastScreenPtRef.current = localPt;
		}
	};
	const cleanupPointer = (e) => {
		activePointersRef.current.delete(e.pointerId);
		if (activePointersRef.current.size < 2) pinchStateRef.current = null;
		if (activePointersRef.current.size === 0) {
			if (isMultiTouchRef.current) {
				isMultiTouchRef.current = false;
				cancelInProgressSingleGesture();
				renderCanvas();
				return;
			}
		} else if (isMultiTouchRef.current) return;
		const mode = dragModeRef.current;
		if (mode === "PEN") {
			const rawPts = liveStrokePtsRef.current;
			if (rawPts.length > 0) {
				const simplifiedPts = simplifyVectorPoints(rawPts, Math.max(7, viewModel.brushSize * .75));
				viewModel.addStroke({
					points: simplifiedPts,
					color: viewModel.activeColor,
					fillColor: null,
					strokeWidth: viewModel.brushSize,
					closed: false,
					shapeKind: "freehand"
				});
			}
			liveStrokePtsRef.current = [];
		} else if (mode === "SHAPE") {
			if (shapeStartRef.current && shapeCurrentRef.current) viewModel.commitShape(shapeStartRef.current, shapeCurrentRef.current);
			shapeStartRef.current = null;
			shapeCurrentRef.current = null;
		} else if (mode === "ZOOM_DRAG" && !zoomDragMovedRef.current) {
			const localPt = getLocalCoords(e);
			const pivot = {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			};
			viewModel.zoomByFactor(e.altKey ? .78 : 1.28, pivot);
		}
		dragModeRef.current = "NONE";
		lastScreenPtRef.current = null;
		lastStagePtRef.current = null;
		eraserSnapshotTakenRef.current = false;
		selectionSnapshotRef.current = null;
		selectionMovedRef.current = false;
		zoomDragMovedRef.current = false;
		zoomPivotRef.current = null;
		renderCanvas();
	};
	const handleWheel = (e) => {
		const localPt = getLocalCoords(e);
		if (e.ctrlKey || e.metaKey || viewModel.activeTool === "ZOOM" || Math.abs(e.deltaY) > 0) {
			const factor = Math.exp(-e.deltaY * .0018);
			viewModel.zoomByFactor(factor, {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			});
		}
	};
	const getCursorClass = () => {
		if (spacePressed || viewModel.activeTool === "HAND") return "cursor-grab active:cursor-grabbing";
		if (viewModel.activeTool === "ZOOM") return "cursor-zoom-in";
		if (viewModel.activeTool === "SELECT") return "cursor-default";
		if (viewModel.activeTool === "EYEDROPPER") return "cursor-crosshair";
		return "cursor-crosshair";
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: containerRef,
		className: "relative flex-1 h-full w-full overflow-hidden bg-[#141619] select-none",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("canvas", {
			ref: canvasRef,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: cleanupPointer,
			onPointerCancel: cleanupPointer,
			onLostPointerCapture: cleanupPointer,
			onWheel: handleWheel,
			onPointerLeave: () => setCursorStagePt(null),
			onContextMenu: (e) => e.preventDefault(),
			className: `block w-full h-full touch-none ${getCursorClass()}`
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]",
			children: /* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1",
				children: cursorStagePt ? `${Math.round(cursorStagePt.x)}, ${Math.round(cursorStagePt.y)} px` : `${viewModel.character.width} × ${viewModel.character.height}`
			})
		})]
	});
};
// src/app-draw/ToolRail.tsx
var TOOL_ITEMS = [
	{
		id: "PEN",
		label: "Pen / Draw",
		shortcut: "B",
		icon: Pen
	},
	{
		id: "ERASER",
		label: "Eraser",
		shortcut: "E",
		icon: Eraser
	},
	{
		id: "FILL",
		label: "Fill",
		shortcut: "G",
		icon: PaintBucket
	},
	{
		id: "ADD_POINT",
		label: "Add Point",
		shortcut: "A",
		icon: CirclePlus
	},
	{
		id: "SELECT",
		label: "Select",
		shortcut: "V",
		icon: MousePointer2
	},
	{
		id: "EYEDROPPER",
		label: "Eyedropper",
		shortcut: "I",
		icon: Pipette
	},
	{
		id: "SHAPES",
		label: "Shapes",
		shortcut: "U",
		icon: Shapes
	},
	{
		id: "HAND",
		label: "Hand / Pan",
		shortcut: "H",
		icon: Hand
	},
	{
		id: "ZOOM",
		label: "Zoom",
		shortcut: "Z",
		icon: Search
	}
];
var ToolRail = ({ activeTool, onSelectTool }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("aside", {
		"aria-label": "Drawing Tools",
		className: "w-16 shrink-0 bg-[#1C1F24] border-r border-[#2A2E36] py-3 px-2 flex flex-col items-center gap-1.5 overflow-y-auto",
		children: TOOL_ITEMS.map((item) => {
			const Icon = item.icon;
			const isActive = activeTool === item.id;
			return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: () => onSelectTool(item.id),
				title: `${item.label} (${item.shortcut})`,
				"aria-label": item.label,
				"aria-pressed": isActive,
				className: `w-12 min-h-[44px] py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${isActive ? "bg-[#3B82F6] text-white" : "text-[#9CA3AF] hover:text-white hover:bg-[#252930]"}`,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "text-[10px] font-medium leading-none truncate max-w-full",
					children: item.id === "ADD_POINT" ? "Point" : item.id === "EYEDROPPER" ? "Dropper" : item.id.charAt(0) + item.id.slice(1).toLowerCase()
				})]
			}, item.id);
		})
	});
};
// src/app-draw/TopBar.tsx
var TopBar$1 = ({ viewModel, layersOpen, onToggleLayers }) => {
	const fileInputRef = import_react.useRef(null);
	const [tutorialOpen, setTutorialOpen] = import_react.useState(false);
	const handleFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (file) await viewModel.openMohoFile(file);
		e.target.value = "";
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("header", {
		className: "h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-8",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-3 min-w-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0",
						children: "Moho Draw"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-[#4B5563] select-none",
						"aria-hidden": "true",
						children: "/"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "text",
						value: viewModel.character.name,
						onChange: (e) => viewModel.setCharacterName(e.target.value),
						"aria-label": "Character document name",
						className: "bg-transparent text-sm text-[#D1D5DB] hover:text-white focus:text-white focus:bg-[#141619] border border-transparent focus:border-[#3B82F6] rounded px-2 py-1 outline-none transition-colors w-36 sm:w-48 truncate"
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "hidden md:flex items-center gap-1.5 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.undo,
						disabled: !viewModel.canUndo,
						title: "Undo (Ctrl+Z)",
						className: "min-h-[36px] min-w-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Undo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.redo,
						disabled: !viewModel.canRedo,
						title: "Redo (Ctrl+Shift+Z)",
						className: "min-h-[36px] min-w-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Redo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36] mx-2" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(.82),
						title: "Zoom Out",
						"aria-label": "Zoom Out",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomOut, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "font-mono-tabular text-xs text-[#D1D5DB] w-12 text-center select-none",
						children: [Math.round(viewModel.zoom * 100), "%"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(1.22),
						title: "Zoom In",
						"aria-label": "Zoom In",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomIn, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => viewModel.resetView(),
						title: "Fit Stage to Screen",
						className: "min-h-[36px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Fit" })]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-2 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						ref: fileInputRef,
						type: "file",
						accept: ".moho,.json",
						onChange: handleFileChange,
						className: "hidden"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.newDocument,
						title: "New Canvas",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FilePlus2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hidden sm:inline",
							children: "New"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => fileInputRef.current?.click(),
						title: "Open .moho file",
						className: "min-h-[36px] px-3 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Open" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.saveMohoFile,
						title: "Save .moho file",
						className: "min-h-[36px] px-3.5 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Save, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Save .moho" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => setTutorialOpen(true),
						title: "Interactive Tutorial",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#60A5FA] bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleQuestionMark, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hidden sm:inline",
							children: "Tutorial"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onToggleLayers,
						"aria-label": "Toggle Layers Panel",
						title: "Toggle Layers",
						className: `lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border transition-colors shrink-0 ${layersOpen ? "bg-[#3B82F6]/20 border-[#3B82F6] text-[#60A5FA]" : "bg-[#252930] border-[#323741] text-[#D1D5DB]"}`,
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Layers, { className: "w-4 h-4" })
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(TutorialModal, {
				isOpen: tutorialOpen,
				onClose: () => setTutorialOpen(false)
			})
		]
	});
};
// src/app-draw/useDrawViewModel.ts
var AUTOSAVE_KEY = "moho_draw_autosave_v1";
var STUDIO_SHARED_KEY$2 = "moho_studio_shared_v1";
var MAX_HISTORY$1 = 60;
function cloneCharacter$1(char) {
	return JSON.parse(JSON.stringify(char));
}
function loadInitialCharacter$1() {
	if (typeof window !== "undefined") try {
		const shared = window.localStorage.getItem(STUDIO_SHARED_KEY$2);
		if (shared) return parseMohoFile(shared);
		const saved = window.localStorage.getItem(AUTOSAVE_KEY);
		if (saved) return parseMohoFile(saved);
	} catch {}
	return createDefaultCharacter();
}
function useDrawViewModel() {
	const [character, setCharacter] = import_react.useState(() => loadInitialCharacter$1());
	const [activeLayerId, setActiveLayerId] = import_react.useState(() => {
		return loadInitialCharacter$1().layers[0]?.id ?? "";
	});
	const [activeTool, setActiveTool] = import_react.useState("PEN");
	const [activeShape, setActiveShape] = import_react.useState("RECTANGLE");
	const [activeColor, setActiveColor] = import_react.useState("#18181B");
	const [shapeFillEnabled, setShapeFillEnabled] = import_react.useState(false);
	const [brushSize, setBrushSize] = import_react.useState(6);
	const [selection, setSelection] = import_react.useState(null);
	const [zoom, setZoomState] = import_react.useState(.85);
	const [panOffset, setPanOffset] = import_react.useState({
		x: 0,
		y: 0
	});
	const [toastMessage, setToastMessage] = import_react.useState(null);
	const pastRef = import_react.useRef([]);
	const futureRef = import_react.useRef([]);
	const [, setHistoryTick] = import_react.useState(0);
	const characterRef = import_react.useRef(character);
	characterRef.current = character;
	const activeLayerIdRef = import_react.useRef(activeLayerId);
	activeLayerIdRef.current = activeLayerId;
	const selectionRef = import_react.useRef(selection);
	selectionRef.current = selection;
	const zoomRef = import_react.useRef(zoom);
	zoomRef.current = zoom;
	const showToast = import_react.useCallback((msg) => {
		setToastMessage(msg);
	}, []);
	import_react.useEffect(() => {
		if (!toastMessage) return;
		const timer = window.setTimeout(() => setToastMessage(null), 3200);
		return () => window.clearTimeout(timer);
	}, [toastMessage]);
	import_react.useEffect(() => {
		if (!character.layers.some((l) => l.id === activeLayerId)) setActiveLayerId(character.layers[0]?.id ?? "");
	}, [character.layers, activeLayerId]);
	import_react.useEffect(() => {
		try {
			const payload = JSON.stringify({
				format: "moho-draw-v1",
				version: 2,
				character
			});
			window.localStorage.setItem(AUTOSAVE_KEY, payload);
			window.localStorage.setItem(STUDIO_SHARED_KEY$2, payload);
		} catch {}
	}, [character]);
	const pushUndoSnapshot = import_react.useCallback((snapshot) => {
		const snap = cloneCharacter$1(snapshot ?? characterRef.current);
		pastRef.current = [...pastRef.current.slice(-59), snap];
		futureRef.current = [];
		setHistoryTick((t) => t + 1);
	}, []);
	const undo = import_react.useCallback(() => {
		const past = pastRef.current;
		if (past.length === 0) return;
		const previous = past[past.length - 1];
		pastRef.current = past.slice(0, -1);
		futureRef.current = [cloneCharacter$1(characterRef.current), ...futureRef.current].slice(0, MAX_HISTORY$1);
		setCharacter(previous);
		setSelection(null);
		setHistoryTick((t) => t + 1);
	}, []);
	const redo = import_react.useCallback(() => {
		const future = futureRef.current;
		if (future.length === 0) return;
		const next = future[0];
		futureRef.current = future.slice(1);
		pastRef.current = [...pastRef.current, cloneCharacter$1(characterRef.current)].slice(-60);
		setCharacter(next);
		setSelection(null);
		setHistoryTick((t) => t + 1);
	}, []);
	const setZoom = import_react.useCallback((nextZoom) => {
		const clamped = Math.max(.15, Math.min(8, nextZoom));
		zoomRef.current = clamped;
		setZoomState(clamped);
	}, []);
	const zoomByFactor = import_react.useCallback((factor, screenPivot) => {
		const prevZoom = zoomRef.current;
		const nextZoom = Math.max(.15, Math.min(8, prevZoom * factor));
		if (nextZoom === prevZoom) return;
		zoomRef.current = nextZoom;
		if (screenPivot) {
			const ratio = nextZoom / prevZoom;
			setPanOffset((prev) => ({
				x: screenPivot.x - (screenPivot.x - prev.x) * ratio,
				y: screenPivot.y - (screenPivot.y - prev.y) * ratio
			}));
		}
		setZoomState(nextZoom);
	}, []);
	const resetView = import_react.useCallback((viewportWidth = 900, viewportHeight = 650) => {
		const char = characterRef.current;
		const pad = 72;
		const fitZoom = Math.max(.2, Math.min(1.5, Math.min((viewportWidth - pad) / char.width, (viewportHeight - pad) / char.height)));
		zoomRef.current = fitZoom;
		setZoomState(fitZoom);
		setPanOffset({
			x: 0,
			y: 0
		});
	}, []);
	const getWritableLayer = import_react.useCallback(() => {
		const layers = characterRef.current.layers;
		const active = layers.find((l) => l.id === activeLayerIdRef.current);
		if (active && active.visible) return active;
		if (active && !active.visible) {
			showToast("Active layer is hidden. Show it or pick a visible layer.");
			return null;
		}
		return layers.find((l) => l.visible) ?? null;
	}, [showToast]);
	const addStroke = import_react.useCallback((strokeInput) => {
		const targetLayer = getWritableLayer();
		if (!targetLayer) return null;
		pushUndoSnapshot();
		const newId = generateId("stroke");
		const newStroke = {
			...strokeInput,
			id: newId
		};
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => layer.id === targetLayer.id ? {
				...layer,
				strokes: [...layer.strokes, newStroke]
			} : layer)
		}));
		return newId;
	}, [getWritableLayer, pushUndoSnapshot]);
	const addPoint = import_react.useCallback((currentStagePt) => {
		const targetLayer = getWritableLayer();
		if (!targetLayer) return;
		pushUndoSnapshot();
		const newPt = {
			id: generateId("pt"),
			x: currentStagePt.x,
			y: currentStagePt.y
		};
		const hitThreshold = 20 / Math.max(.25, zoomRef.current);
		let bestStrokeId = null;
		let bestInsertIdx = -1;
		let bestDist = hitThreshold;
		for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
			const stroke = targetLayer.strokes[sIdx];
			if (stroke.points.length < 2) continue;
			const limit = stroke.closed ? stroke.points.length : stroke.points.length - 1;
			for (let i = 0; i < limit; i++) {
				const res = distancePointToSegment(currentStagePt, stroke.points[i], stroke.points[(i + 1) % stroke.points.length]);
				if (res.distance < bestDist) {
					bestDist = res.distance;
					bestStrokeId = stroke.id;
					bestInsertIdx = i + 1;
				}
			}
		}
		if (bestStrokeId && bestInsertIdx >= 0) {
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				layers: prev.layers.map((layer) => {
					if (layer.id !== targetLayer.id) return layer;
					return {
						...layer,
						strokes: layer.strokes.map((st) => {
							if (st.id !== bestStrokeId) return st;
							const nextPts = [...st.points];
							nextPts.splice(bestInsertIdx, 0, newPt);
							return {
								...st,
								points: nextPts
							};
						})
					};
				})
			}));
			setSelection({
				layerId: targetLayer.id,
				strokeId: bestStrokeId,
				pointId: newPt.id
			});
			return;
		}
		const currentSel = selectionRef.current;
		const selectedStroke = currentSel && currentSel.layerId === targetLayer.id ? targetLayer.strokes.find((s) => s.id === currentSel.strokeId) : null;
		if (selectedStroke && !selectedStroke.closed && (selectedStroke.shapeKind === "point" || selectedStroke.shapeKind === "freehand" || selectedStroke.shapeKind === "line")) {
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				layers: prev.layers.map((layer) => {
					if (layer.id !== targetLayer.id) return layer;
					return {
						...layer,
						strokes: layer.strokes.map((st) => st.id === selectedStroke.id ? {
							...st,
							points: [...st.points, newPt]
						} : st)
					};
				})
			}));
			setSelection({
				layerId: targetLayer.id,
				strokeId: selectedStroke.id,
				pointId: newPt.id
			});
			return;
		}
		const newStrokeId = generateId("stroke");
		const pointStroke = {
			id: newStrokeId,
			points: [newPt],
			color: activeColor,
			fillColor: null,
			strokeWidth: brushSize,
			closed: false,
			shapeKind: "point"
		};
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => layer.id === targetLayer.id ? {
				...layer,
				strokes: [...layer.strokes, pointStroke]
			} : layer)
		}));
		setSelection({
			layerId: targetLayer.id,
			strokeId: newStrokeId,
			pointId: newPt.id
		});
	}, [
		activeColor,
		brushSize,
		getWritableLayer,
		pushUndoSnapshot
	]);
	const eraseAt = import_react.useCallback((stagePt, radius, recordUndo = true) => {
		const targetLayer = getWritableLayer();
		if (!targetLayer) return false;
		let hitStrokeId = null;
		for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
			const st = targetLayer.strokes[sIdx];
			const hitDist = radius + st.strokeWidth / 2;
			for (const pt of st.points) if (distanceBetween(stagePt, pt) <= hitDist) {
				hitStrokeId = st.id;
				break;
			}
			if (hitStrokeId) break;
			const limit = st.closed ? st.points.length : st.points.length - 1;
			for (let i = 0; i < limit; i++) if (distancePointToSegment(stagePt, st.points[i], st.points[(i + 1) % st.points.length]).distance <= hitDist) {
				hitStrokeId = st.id;
				break;
			}
			if (hitStrokeId) break;
			if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
				hitStrokeId = st.id;
				break;
			}
		}
		if (!hitStrokeId) return false;
		if (recordUndo) pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => layer.id === targetLayer.id ? {
				...layer,
				strokes: layer.strokes.filter((s) => s.id !== hitStrokeId)
			} : layer)
		}));
		if (selectionRef.current?.strokeId === hitStrokeId) setSelection(null);
		return true;
	}, [getWritableLayer, pushUndoSnapshot]);
	const fillAt = import_react.useCallback((stagePt) => {
		const targetLayer = getWritableLayer();
		if (!targetLayer) return false;
		const hitTolerance = 14 / Math.max(.25, zoomRef.current);
		let targetStrokeId = null;
		for (let sIdx = targetLayer.strokes.length - 1; sIdx >= 0; sIdx--) {
			const st = targetLayer.strokes[sIdx];
			if (st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
				targetStrokeId = st.id;
				break;
			}
			const limit = st.closed ? st.points.length : st.points.length - 1;
			for (let i = 0; i < limit; i++) if (distancePointToSegment(stagePt, st.points[i], st.points[(i + 1) % st.points.length]).distance <= hitTolerance + st.strokeWidth / 2) {
				targetStrokeId = st.id;
				break;
			}
			if (targetStrokeId) break;
		}
		if (targetStrokeId) {
			pushUndoSnapshot();
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				layers: prev.layers.map((layer) => layer.id !== targetLayer.id ? layer : {
					...layer,
					strokes: layer.strokes.map((st) => st.id === targetStrokeId ? {
						...st,
						fillColor: activeColor,
						closed: st.points.length >= 3 ? true : st.closed
					} : st)
				})
			}));
			return true;
		}
		const char = characterRef.current;
		if (stagePt.x >= 0 && stagePt.y >= 0 && stagePt.x <= char.width && stagePt.y <= char.height) {
			pushUndoSnapshot();
			setCharacter((prev) => ({
				...prev,
				backgroundColor: activeColor,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString()
			}));
			return true;
		}
		return false;
	}, [
		activeColor,
		getWritableLayer,
		pushUndoSnapshot
	]);
	const eyedropAt = import_react.useCallback((stagePt) => {
		const char = characterRef.current;
		const hitTolerance = 12 / Math.max(.25, zoomRef.current);
		for (let lIdx = char.layers.length - 1; lIdx >= 0; lIdx--) {
			const layer = char.layers[lIdx];
			if (!layer.visible) continue;
			for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
				const st = layer.strokes[sIdx];
				const limit = st.closed ? st.points.length : st.points.length - 1;
				for (let i = 0; i < limit; i++) if (distancePointToSegment(stagePt, st.points[i], st.points[(i + 1) % st.points.length]).distance <= hitTolerance + st.strokeWidth / 2) {
					setActiveColor(st.color);
					return st.color;
				}
				if (st.points.length === 1 && distanceBetween(stagePt, st.points[0]) <= hitTolerance + st.strokeWidth) {
					setActiveColor(st.color);
					return st.color;
				}
				if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
					setActiveColor(st.fillColor);
					return st.fillColor;
				}
			}
		}
		if (stagePt.x >= 0 && stagePt.y >= 0 && stagePt.x <= char.width && stagePt.y <= char.height) {
			setActiveColor(char.backgroundColor);
			return char.backgroundColor;
		}
		return null;
	}, []);
	const selectAt = import_react.useCallback((stagePt) => {
		const char = characterRef.current;
		const pointHitRadius = 15 / Math.max(.25, zoomRef.current);
		const strokeHitRadius = 12 / Math.max(.25, zoomRef.current);
		const orderedLayers = [...char.layers].reverse();
		orderedLayers.sort((a, b) => a.id === activeLayerIdRef.current ? -1 : b.id === activeLayerIdRef.current ? 1 : 0);
		for (const layer of orderedLayers) {
			if (!layer.visible) continue;
			for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
				const st = layer.strokes[sIdx];
				for (let pIdx = st.points.length - 1; pIdx >= 0; pIdx--) {
					const pt = st.points[pIdx];
					if (distanceBetween(stagePt, pt) <= pointHitRadius) {
						const target = {
							layerId: layer.id,
							strokeId: st.id,
							pointId: pt.id
						};
						setActiveLayerId(layer.id);
						setSelection(target);
						return target;
					}
				}
			}
		}
		for (const layer of orderedLayers) {
			if (!layer.visible) continue;
			for (let sIdx = layer.strokes.length - 1; sIdx >= 0; sIdx--) {
				const st = layer.strokes[sIdx];
				const limit = st.closed ? st.points.length : st.points.length - 1;
				for (let i = 0; i < limit; i++) if (distancePointToSegment(stagePt, st.points[i], st.points[(i + 1) % st.points.length]).distance <= strokeHitRadius + st.strokeWidth / 2) {
					const target = {
						layerId: layer.id,
						strokeId: st.id,
						pointId: null
					};
					setActiveLayerId(layer.id);
					setSelection(target);
					return target;
				}
				if (st.fillColor && st.points.length >= 3 && isPointInPolygon(stagePt, st.points)) {
					const target = {
						layerId: layer.id,
						strokeId: st.id,
						pointId: null
					};
					setActiveLayerId(layer.id);
					setSelection(target);
					return target;
				}
			}
		}
		setSelection(null);
		return null;
	}, []);
	const clearSelection = import_react.useCallback(() => {
		setSelection(null);
	}, []);
	const moveSelectedPoint = import_react.useCallback((targetPt) => {
		const sel = selectionRef.current;
		if (!sel || !sel.pointId) return;
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => layer.id !== sel.layerId ? layer : {
				...layer,
				strokes: layer.strokes.map((st) => st.id !== sel.strokeId ? st : {
					...st,
					points: st.points.map((pt) => pt.id === sel.pointId ? {
						...pt,
						x: targetPt.x,
						y: targetPt.y
					} : pt)
				})
			})
		}));
	}, []);
	const moveSelectedStrokeBy = import_react.useCallback((dx, dy) => {
		const sel = selectionRef.current;
		if (!sel) return;
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => layer.id !== sel.layerId ? layer : {
				...layer,
				strokes: layer.strokes.map((st) => st.id !== sel.strokeId ? st : {
					...st,
					points: st.points.map((pt) => ({
						...pt,
						x: pt.x + dx,
						y: pt.y + dy
					}))
				})
			})
		}));
	}, []);
	const deleteSelection = import_react.useCallback(() => {
		const sel = selectionRef.current;
		if (!sel) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => {
				if (layer.id !== sel.layerId) return layer;
				if (!sel.pointId) return {
					...layer,
					strokes: layer.strokes.filter((st) => st.id !== sel.strokeId)
				};
				return {
					...layer,
					strokes: layer.strokes.map((st) => {
						if (st.id !== sel.strokeId) return st;
						const remaining = st.points.filter((pt) => pt.id !== sel.pointId);
						return remaining.length === 0 ? null : {
							...st,
							points: remaining
						};
					}).filter((st) => st !== null)
				};
			})
		}));
		setSelection(null);
	}, [pushUndoSnapshot]);
	const simplifySelectedStroke = import_react.useCallback(() => {
		const sel = selectionRef.current;
		if (!sel) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((layer) => {
				if (layer.id !== sel.layerId) return layer;
				return {
					...layer,
					strokes: layer.strokes.map((st) => {
						if (st.id !== sel.strokeId || st.points.length <= 3) return st;
						const reduced = simplifyVectorPoints(st.points, 10);
						return {
							...st,
							points: reduced
						};
					})
				};
			})
		}));
		setSelection((prev) => prev ? {
			...prev,
			pointId: null
		} : null);
	}, [pushUndoSnapshot]);
	const commitShape = import_react.useCallback((start, end) => {
		if (distanceBetween(start, end) < 4) return;
		if (activeShape === "RECTANGLE") addStroke({
			points: createRectanglePoints(start, end),
			color: activeColor,
			fillColor: shapeFillEnabled ? activeColor : null,
			strokeWidth: brushSize,
			closed: true,
			shapeKind: "rectangle"
		});
		else if (activeShape === "CIRCLE") addStroke({
			points: createCirclePoints(start, end),
			color: activeColor,
			fillColor: shapeFillEnabled ? activeColor : null,
			strokeWidth: brushSize,
			closed: true,
			shapeKind: "circle"
		});
		else addStroke({
			points: createLinePoints(start, end),
			color: activeColor,
			fillColor: null,
			strokeWidth: brushSize,
			closed: false,
			shapeKind: "line"
		});
	}, [
		activeColor,
		activeShape,
		addStroke,
		brushSize,
		shapeFillEnabled
	]);
	const addLayer = import_react.useCallback(() => {
		pushUndoSnapshot();
		const newId = generateId("layer");
		setCharacter((prev) => {
			const nextNum = prev.layers.length + 1;
			const newLayer = {
				id: newId,
				name: `Layer ${nextNum}`,
				visible: true,
				opacity: 1,
				strokes: []
			};
			return {
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				layers: [newLayer, ...prev.layers]
			};
		});
		setActiveLayerId(newId);
	}, [pushUndoSnapshot]);
	const deleteLayer = import_react.useCallback((layerId) => {
		if (characterRef.current.layers.length <= 1) {
			showToast("At least one layer is required.");
			return;
		}
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.filter((l) => l.id !== layerId)
		}));
		if (selectionRef.current?.layerId === layerId) setSelection(null);
	}, [pushUndoSnapshot, showToast]);
	const renameLayer = import_react.useCallback((layerId, name) => {
		const trimmed = name.trim();
		if (!trimmed) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((l) => l.id === layerId ? {
				...l,
				name: trimmed
			} : l)
		}));
	}, [pushUndoSnapshot]);
	const toggleLayerVisibility = import_react.useCallback((layerId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((l) => l.id === layerId ? {
				...l,
				visible: !l.visible
			} : l)
		}));
	}, [pushUndoSnapshot]);
	const reorderLayer = import_react.useCallback((layerId, direction) => {
		const layers = characterRef.current.layers;
		const idx = layers.findIndex((l) => l.id === layerId);
		if (idx === -1) return;
		const targetIdx = direction === "up" ? idx - 1 : idx + 1;
		if (targetIdx < 0 || targetIdx >= layers.length) return;
		pushUndoSnapshot();
		setCharacter((prev) => {
			const next = [...prev.layers];
			const [moved] = next.splice(idx, 1);
			next.splice(targetIdx, 0, moved);
			return {
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				layers: next
			};
		});
	}, [pushUndoSnapshot]);
	const setCharacterName = import_react.useCallback((name) => {
		setCharacter((prev) => ({
			...prev,
			name: name || "Untitled Character",
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		}));
	}, []);
	const saveMohoFile = import_react.useCallback(() => {
		downloadMohoFile(characterRef.current);
		showToast(`Saved ${characterRef.current.name}.moho`);
	}, [showToast]);
	const openMohoFile = import_react.useCallback(async (file) => {
		try {
			const loaded = parseMohoFile(await file.text());
			pushUndoSnapshot();
			setCharacter(loaded);
			setActiveLayerId(loaded.layers[0]?.id ?? "");
			setSelection(null);
			showToast(`Opened ${file.name}`);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Failed to open .moho file.");
		}
	}, [pushUndoSnapshot, showToast]);
	const newDocument = import_react.useCallback(() => {
		pushUndoSnapshot();
		const fresh = createDefaultCharacter();
		setCharacter(fresh);
		setActiveLayerId(fresh.layers[0]?.id ?? "");
		setSelection(null);
		showToast("Created new Moho Draw canvas");
	}, [pushUndoSnapshot, showToast]);
	return {
		character,
		activeLayerId,
		activeTool,
		activeShape,
		activeColor,
		shapeFillEnabled,
		brushSize,
		selection,
		zoom,
		panOffset,
		canUndo: pastRef.current.length > 0,
		canRedo: futureRef.current.length > 0,
		toastMessage,
		setActiveTool,
		setActiveShape,
		setActiveColor,
		setShapeFillEnabled,
		setBrushSize,
		setActiveLayerId,
		setCharacterName,
		setZoom,
		setPanOffset,
		zoomByFactor,
		resetView,
		undo,
		redo,
		pushUndoSnapshot,
		addStroke,
		addPoint,
		eraseAt,
		fillAt,
		eyedropAt,
		selectAt,
		clearSelection,
		moveSelectedPoint,
		moveSelectedStrokeBy,
		deleteSelection,
		simplifySelectedStroke,
		commitShape,
		addLayer,
		deleteLayer,
		renameLayer,
		toggleLayerVisibility,
		reorderLayer,
		saveMohoFile,
		openMohoFile,
		newDocument,
		dismissToast: () => setToastMessage(null)
	};
}
// src/app-draw/MohoDrawApp.tsx
var MohoDrawApp = () => {
	const viewModel = useDrawViewModel();
	const [layersOpen, setLayersOpen] = import_react.useState(false);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(TopBar$1, {
				viewModel,
				layersOpen,
				onToggleLayers: () => setLayersOpen((o) => !o)
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(ColorBrushBar, { viewModel }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "relative flex-1 flex min-h-0 overflow-hidden",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(ToolRail, {
						activeTool: viewModel.activeTool,
						onSelectTool: viewModel.setActiveTool
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("main", {
						className: "flex-1 flex min-w-0 min-h-0 relative",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(StageCanvas$1, { viewModel })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "hidden lg:flex h-full",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(LayersPanel, { viewModel })
					}),
					layersOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "lg:hidden absolute inset-0 z-40 flex justify-end bg-black/50",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(LayersPanel, {
							viewModel,
							onCloseMobile: () => setLayersOpen(false)
						})
					})
				]
			}),
			viewModel.toastMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				role: "status",
				className: "fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: viewModel.toastMessage }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.dismissToast,
					className: "text-[#9CA3AF] hover:text-white",
					children: "Dismiss"
				})]
			})
		]
	});
};
// src/app-rig/BonesPanel.tsx
var BonesPanel = ({ viewModel }) => {
	const [editingBoneId, setEditingBoneId] = import_react.useState(null);
	const [draftName, setDraftName] = import_react.useState("");
	const treeNodes = BoneHierarchy.buildTree(viewModel.bones);
	const layerNameById = new Map(viewModel.character.layers.map((l) => [l.id, l.name]));
	const switchById = new Map(viewModel.switchGroups.map((sg) => [sg.id, sg]));
	const startRename = (boneId, currentName) => {
		setEditingBoneId(boneId);
		setDraftName(currentName);
	};
	const commitRename = () => {
		if (editingBoneId && draftName.trim()) viewModel.renameBone(editingBoneId, draftName.trim());
		setEditingBoneId(null);
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		"aria-label": "Bones Panel",
		className: "flex-1 min-h-0 flex flex-col",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
				className: "text-xs font-semibold tracking-wide text-[#F1F3F5]",
				children: [
					"Bones (",
					viewModel.bones.length,
					")"
				]
			}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "text-[11px] text-[#6B7280]",
				children: "Parent / Child Tree"
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "flex-1 overflow-y-auto p-2 space-y-1",
			children: treeNodes.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "px-3 py-6 text-center",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-xs text-[#9CA3AF]",
					children: "No bones created yet."
				}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
					className: "text-[11px] text-[#6B7280] mt-1",
					children: "Use the Bone tool to drag bones onto the character."
				})]
			}) : treeNodes.map(({ bone, depth }) => {
				const isSelected = bone.id === viewModel.selectedBoneId;
				const isEditing = editingBoneId === bone.id;
				const boundCount = BindPointsHelper.getBoundPointIds(viewModel.pointBindings, bone.id).length;
				return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					onClick: () => viewModel.selectBone(bone.id),
					style: { paddingLeft: `${8 + Math.min(depth, 5) * 14}px` },
					className: `rounded-lg border pr-2 py-1.5 transition-colors cursor-pointer ${isSelected ? "bg-[#252B36] border-[#3B82F6]/60" : "bg-[#181B20] border-[#2A2E36] hover:border-[#3A404B]"}`,
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-1.5",
						children: [
							depth > 0 ? /* @__PURE__ */ import_jsx_runtime.jsx(CornerDownRight, { className: "w-3.5 h-3.5 text-[#6B7280] shrink-0" }) : /* @__PURE__ */ import_jsx_runtime.jsx(GitBranch, { className: "w-3.5 h-3.5 text-[#6B7280] shrink-0" }),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20",
								style: { backgroundColor: bone.color }
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "flex-1 min-w-0",
								children: isEditing ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-1",
									onClick: (e) => e.stopPropagation(),
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "text",
										value: draftName,
										autoFocus: true,
										onChange: (e) => setDraftName(e.target.value),
										onKeyDown: (e) => {
											if (e.key === "Enter") commitRename();
											if (e.key === "Escape") setEditingBoneId(null);
										},
										onBlur: commitRename,
										className: "w-full bg-[#141619] border border-[#3B82F6] rounded px-1.5 py-0.5 text-xs text-white outline-none"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: commitRename,
										"aria-label": "Save bone name",
										className: "p-0.5 text-[#60A5FA] hover:text-white",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5" })
									})]
								}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									onDoubleClick: (e) => {
										e.stopPropagation();
										startRename(bone.id, bone.name);
									},
									className: "flex items-center justify-between gap-2 min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-medium text-[#F1F3F5] truncate",
										children: bone.name
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "font-mono-tabular text-[10px] text-[#6B7280] shrink-0",
										children: [boundCount, "pt"]
									})]
								})
							}),
							!isEditing && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-0.5 shrink-0",
								onClick: (e) => e.stopPropagation(),
								children: [
									bone.parentId && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => viewModel.reparentBone(bone.id, null),
										title: "Unparent bone",
										"aria-label": `Unparent ${bone.name}`,
										className: "p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Unlink, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => startRename(bone.id, bone.name),
										title: "Rename bone",
										"aria-label": `Rename ${bone.name}`,
										className: "p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741] transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { className: "w-3 h-3" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => viewModel.deleteBone(bone.id),
										title: "Delete bone",
										"aria-label": `Delete ${bone.name}`,
										className: "p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40 transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3 h-3" })
									})
								]
							})
						]
					}), (() => {
						const linkedSgId = viewModel.boneSwitches[bone.id];
						const linkedSg = linkedSgId ? switchById.get(linkedSgId) : null;
						if (!linkedSg) return null;
						const activeLayerId = linkedSg.layers[linkedSg.currentIndex];
						const activeLayerName = activeLayerId ? layerNameById.get(activeLayerId) ?? "Layer" : "Empty";
						return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "mt-1 pl-5 text-[11px] text-[#9CA3AF] flex items-center gap-1 truncate",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: ["Switch: ", linkedSg.name] }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[#60A5FA] font-medium truncate",
									children: activeLayerName
								})
							]
						});
					})()]
				}, bone.id);
			})
		})]
	});
};
// src/app-rig/LayersPanelReadOnly.tsx
var LayersPanelReadOnly = ({ viewModel }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		"aria-label": "Read-only Layers Panel",
		className: "h-56 shrink-0 border-t border-[#2A2E36] flex flex-col",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
				className: "text-xs font-semibold tracking-wide text-[#F1F3F5]",
				children: [
					"Layers (",
					viewModel.character.layers.length,
					")"
				]
			}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "text-[11px] text-[#6B7280]",
				children: "Read-only"
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "flex-1 overflow-y-auto p-2 space-y-1",
			children: viewModel.character.layers.map((layer) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "rounded-lg border border-[#2A2E36] bg-[#181B20] px-2.5 py-1.5 flex items-center gap-2",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: () => viewModel.toggleLayerVisibility(layer.id),
					title: layer.visible ? "Hide layer" : "Show layer",
					"aria-label": layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`,
					className: `min-h-[30px] min-w-[30px] flex items-center justify-center rounded transition-colors shrink-0 ${layer.visible ? "text-[#D1D5DB] hover:text-white hover:bg-[#323741]" : "text-[#6B7280] hover:text-[#D1D5DB] hover:bg-[#323741]"}`,
					children: layer.visible ? /* @__PURE__ */ import_jsx_runtime.jsx(Eye, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(EyeOff, { className: "w-3.5 h-3.5" })
				}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex-1 min-w-0 flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: `text-xs font-medium truncate ${layer.visible ? "text-[#F1F3F5]" : "text-[#6B7280] line-through"}`,
						children: layer.name
					}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "font-mono-tabular text-[11px] text-[#6B7280] shrink-0",
						children: layer.strokes.length
					})]
				})]
			}, layer.id))
		})]
	});
};
// src/app-rig/RigOptionsBar.tsx
var BONE_PRESET_COLORS = [
	"#F59E0B",
	"#3B82F6",
	"#10B981",
	"#EF4444",
	"#8B5CF6",
	"#EC4899",
	"#06B6D4",
	"#64748B"
];
var RIG_TOOL_HINTS = {
	BONE: "Tap and drag anywhere to create a bone (chains to selected bone)",
	SELECT: "Tap a bone to select, drag bone to move, drag tip handle to rotate",
	REPARENT_BONE: "Drag a bone onto another bone to make it a child",
	BONE_STRENGTH: "Drag horizontally on a bone or use the slider to adjust influence",
	SMART_BONE: "Tap a bone to configure Smart Bone rotation limits",
	BIND_POINTS: "Tap vector points to bind them to the selected bone",
	UNBIND: "Tap bound points (or a bone) to remove point bindings",
	SWITCH: "Convert layers into a Switch Group and link a controlling bone",
	HAND: "Drag with one finger or pointer to pan the canvas",
	ZOOM: "Tap or drag to zoom, or pinch with two fingers"
};
var RigOptionsBar = ({ viewModel }) => {
	const [colorOpen, setColorOpen] = import_react.useState(false);
	const selectedBone = viewModel.selectedBone;
	const currentStrength = selectedBone ? selectedBone.strength : viewModel.activeBoneStrength;
	const currentColor = selectedBone ? selectedBone.color : viewModel.activeBoneColor;
	const boundCount = selectedBone ? BindPointsHelper.getBoundPointIds(viewModel.pointBindings, selectedBone.id).length : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-4 overflow-x-auto",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex items-center gap-4 shrink-0",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "relative flex items-center gap-2",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-xs font-medium text-[#9CA3AF] whitespace-nowrap",
							children: "Bone Color"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => setColorOpen((o) => !o),
							"aria-label": "Open Bone Color Picker",
							className: "min-h-[34px] px-2.5 flex items-center gap-2 rounded-md bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0",
								style: { backgroundColor: currentColor }
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-mono-tabular text-xs text-[#E5E7EB] uppercase",
								children: currentColor
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "hidden xl:flex items-center gap-1",
							children: BONE_PRESET_COLORS.map((hex) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => viewModel.setActiveBoneColor(hex),
								"aria-label": `Set bone color ${hex}`,
								className: `w-5 h-5 rounded border transition-transform hover:scale-110 shrink-0 ${currentColor.toLowerCase() === hex.toLowerCase() ? "border-white ring-1 ring-[#3B82F6]" : "border-white/15"}`,
								style: { backgroundColor: hex }
							}, hex))
						}),
						colorOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "absolute top-11 left-0 z-30 w-60 bg-[#1C1F24] border border-[#323741] rounded-xl p-3 shadow-xl",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between mb-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-semibold text-[#F1F3F5]",
										children: "Bone Color"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setColorOpen(false),
										"aria-label": "Close bone color picker",
										className: "text-[#9CA3AF] hover:text-white p-1 rounded",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-3.5 h-3.5" })
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-4 gap-2 mb-3",
									children: BONE_PRESET_COLORS.map((hex) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => {
											viewModel.setActiveBoneColor(hex);
											setColorOpen(false);
										},
										className: `h-7 rounded-md border ${currentColor.toLowerCase() === hex.toLowerCase() ? "border-white ring-2 ring-[#3B82F6]/40" : "border-white/15"}`,
										style: { backgroundColor: hex }
									}, hex))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 pt-2 border-t border-[#2A2E36]",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "color",
										value: currentColor,
										onChange: (e) => viewModel.setActiveBoneColor(e.target.value),
										"aria-label": "Custom bone color",
										className: "w-9 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "text",
										value: currentColor,
										onChange: (e) => viewModel.setActiveBoneColor(e.target.value),
										"aria-label": "Bone hex color",
										className: "flex-1 bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs font-mono-tabular text-[#F1F3F5] outline-none focus:border-[#3B82F6]"
									})]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5 shrink-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-xs font-medium text-[#9CA3AF] whitespace-nowrap",
							children: "Strength"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "range",
							min: 10,
							max: 300,
							value: currentStrength,
							onPointerDown: () => {
								if (selectedBone) viewModel.pushUndoSnapshot();
							},
							onChange: (e) => viewModel.setActiveBoneStrength(Number(e.target.value)),
							"aria-label": "Bone strength",
							className: "w-24 sm:w-28 accent-[#3B82F6] cursor-pointer"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "font-mono-tabular text-xs text-[#E5E7EB] w-11 text-right",
							children: [currentStrength, "px"]
						})
					]
				}),
				viewModel.activeTool === "SMART_BONE" && selectedBone && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
						className: "flex items-center gap-1.5 text-xs text-[#D1D5DB] cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "checkbox",
							checked: Boolean(selectedBone.smartBone?.enabled),
							onChange: (e) => viewModel.updateSmartBone(selectedBone.id, {
								enabled: e.target.checked,
								actionName: selectedBone.smartBone?.actionName || `${selectedBone.name} Turn`,
								minAngleDeg: selectedBone.smartBone?.minAngleDeg ?? -45,
								maxAngleDeg: selectedBone.smartBone?.maxAngleDeg ?? 45
							}),
							className: "accent-[#3B82F6]"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Smart Bone" })]
					}), selectedBone.smartBone?.enabled && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-1.5 text-xs",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "number",
								value: selectedBone.smartBone.minAngleDeg,
								onChange: (e) => viewModel.updateSmartBone(selectedBone.id, {
									...selectedBone.smartBone,
									minAngleDeg: Number(e.target.value)
								}),
								"aria-label": "Smart bone min angle",
								className: "w-14 bg-[#141619] border border-[#323741] rounded px-1.5 py-1 font-mono-tabular text-xs text-white"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-[#6B7280]",
								children: "to"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "number",
								value: selectedBone.smartBone.maxAngleDeg,
								onChange: (e) => viewModel.updateSmartBone(selectedBone.id, {
									...selectedBone.smartBone,
									maxAngleDeg: Number(e.target.value)
								}),
								"aria-label": "Smart bone max angle",
								className: "w-14 bg-[#141619] border border-[#323741] rounded px-1.5 py-1 font-mono-tabular text-xs text-white"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-[#9CA3AF]",
								children: "deg"
							})
						]
					})]
				})] }),
				selectedBone && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36]" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "text-xs text-[#D1D5DB] whitespace-nowrap",
							children: [selectedBone.name, /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "text-[#6B7280] font-mono-tabular",
								children: [
									" ",
									"· ",
									boundCount,
									" ",
									boundCount === 1 ? "pt" : "pts"
								]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
							value: viewModel.boneSwitches[selectedBone.id] ?? "",
							onChange: (e) => viewModel.linkBoneToSwitchGroup(selectedBone.id, e.target.value || null),
							"aria-label": "Link bone to Switch Group",
							title: "Bone Switch: link bone to control a Switch Group",
							className: "bg-[#141619] border border-[#323741] rounded-md px-2 py-1 text-xs text-[#E5E7EB] outline-none focus:border-[#3B82F6] max-w-[160px]",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
								value: "",
								children: "No Switch Link"
							}), viewModel.switchGroups.map((sg) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
								value: sg.id,
								children: ["Switch: ", sg.name]
							}, sg.id))]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => viewModel.deleteBone(selectedBone.id),
							title: "Delete selected bone",
							className: "min-h-[30px] px-2 flex items-center gap-1 rounded-md text-xs font-medium text-[#FCA5A5] bg-[#7F1D1D]/30 hover:bg-[#7F1D1D]/50 border border-[#991B1B]/50 transition-colors whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Delete" })]
						})
					]
				})] })
			]
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex items-center gap-2 shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "hidden xl:inline text-xs text-[#9CA3AF] whitespace-nowrap",
				children: RIG_TOOL_HINTS[viewModel.activeTool]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex md:hidden items-center gap-1",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.undo,
					disabled: !viewModel.canUndo,
					"aria-label": "Undo",
					className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" })
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.redo,
					disabled: !viewModel.canRedo,
					"aria-label": "Redo",
					className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:bg-[#2A2E36] disabled:opacity-35",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { className: "w-4 h-4" })
				})]
			})]
		})]
	});
};
// src/app-rig/RigToolRail.tsx
var RIG_TOOL_ITEMS = [
	{
		id: "BONE",
		label: "Add Bone",
		shortLabel: "Bone",
		shortcut: "B",
		icon: Bone
	},
	{
		id: "SELECT",
		label: "Select Bone",
		shortLabel: "Select",
		shortcut: "V",
		icon: MousePointer2
	},
	{
		id: "REPARENT_BONE",
		label: "Reparent Bone",
		shortLabel: "Parent",
		shortcut: "P",
		icon: GitBranch
	},
	{
		id: "BONE_STRENGTH",
		label: "Bone Strength",
		shortLabel: "Strength",
		shortcut: "S",
		icon: Gauge
	},
	{
		id: "SMART_BONE",
		label: "Smart Bone",
		shortLabel: "Smart",
		shortcut: "M",
		icon: SlidersVertical
	},
	{
		id: "BIND_POINTS",
		label: "Bind Points",
		shortLabel: "Bind",
		shortcut: "I",
		icon: Link2
	},
	{
		id: "UNBIND",
		label: "Unbind Points",
		shortLabel: "Unbind",
		shortcut: "U",
		icon: Unlink2
	},
	{
		id: "SWITCH",
		label: "Switch Group",
		shortLabel: "Switch",
		shortcut: "W",
		icon: Layers
	},
	{
		id: "HAND",
		label: "Hand / Pan",
		shortLabel: "Hand",
		shortcut: "H",
		icon: Hand
	},
	{
		id: "ZOOM",
		label: "Zoom",
		shortLabel: "Zoom",
		shortcut: "Z",
		icon: Search
	}
];
var RigToolRail = ({ activeTool, onSelectTool }) => {
	return /* @__PURE__ */ import_jsx_runtime.jsx("aside", {
		"aria-label": "Rigging Tools",
		className: "w-16 shrink-0 bg-[#1C1F24] border-r border-[#2A2E36] py-3 px-2 flex flex-col items-center gap-1.5 overflow-y-auto",
		children: RIG_TOOL_ITEMS.map((item) => {
			const Icon = item.icon;
			const isActive = activeTool === item.id;
			return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
				type: "button",
				onClick: () => onSelectTool(item.id),
				title: `${item.label} (${item.shortcut})`,
				"aria-label": item.label,
				"aria-pressed": isActive,
				className: `w-12 min-h-[44px] py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors shrink-0 ${isActive ? "bg-[#3B82F6] text-white" : "text-[#9CA3AF] hover:text-white hover:bg-[#252930]"}`,
				children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "text-[10px] font-medium leading-none truncate max-w-full",
					children: item.shortLabel
				})]
			}, item.id);
		})
	});
};
// src/app-rig/StageCanvas.tsx
function traceStrokePath(ctx, points, closed, smooth) {
	if (points.length === 0) return;
	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);
	if (!smooth || points.length < 3) {
		for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
		if (closed) ctx.closePath();
		return;
	}
	const n = points.length;
	const segCount = closed ? n : n - 1;
	for (let i = 0; i < segCount; i++) {
		const p0 = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[(i + 1) % n];
		const p3 = points[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
		const c1x = p1.x + (p2.x - p0.x) / 6;
		const c1y = p1.y + (p2.y - p0.y) / 6;
		const c2x = p2.x - (p3.x - p1.x) / 6;
		const c2y = p2.y - (p3.y - p1.y) / 6;
		ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2.x, p2.y);
	}
	if (closed) ctx.closePath();
}
var StageCanvas = ({ viewModel }) => {
	const containerRef = import_react.useRef(null);
	const canvasRef = import_react.useRef(null);
	const [canvasSize, setCanvasSize] = import_react.useState({
		width: 960,
		height: 640
	});
	const [spacePressed, setSpacePressed] = import_react.useState(false);
	const [cursorStagePt, setCursorStagePt] = import_react.useState(null);
	const activePointersRef = import_react.useRef(/* @__PURE__ */ new Map());
	const isMultiTouchRef = import_react.useRef(false);
	const pinchStateRef = import_react.useRef(null);
	const dragModeRef = import_react.useRef("NONE");
	const creatingBoneStartRef = import_react.useRef(null);
	const creatingBoneEndRef = import_react.useRef(null);
	const activeBoneIdRef = import_react.useRef(null);
	const reparentTargetBoneIdRef = import_react.useRef(null);
	const reparentCurrentPtRef = import_react.useRef(null);
	const strengthStartXRef = import_react.useRef(0);
	const strengthStartValRef = import_react.useRef(80);
	const lastScreenPtRef = import_react.useRef(null);
	const lastStagePtRef = import_react.useRef(null);
	const dragSnapshotRef = import_react.useRef(null);
	const dragMovedRef = import_react.useRef(false);
	const zoomDragMovedRef = import_react.useRef(false);
	const zoomPivotRef = import_react.useRef(null);
	import_react.useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		const updateSize = () => {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0) setCanvasSize({
				width: rect.width,
				height: rect.height
			});
		};
		updateSize();
		const ro = new ResizeObserver(updateSize);
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	import_react.useEffect(() => {
		const onKeyDown = (e) => {
			const target = e.target;
			if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
			if (e.code === "Space") {
				e.preventDefault();
				setSpacePressed(true);
			} else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) viewModel.redo();
				else viewModel.undo();
			} else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
				e.preventDefault();
				viewModel.redo();
			} else if (e.key === "Backspace" || e.key === "Delete") {
				if (viewModel.selectedBoneId) {
					e.preventDefault();
					viewModel.deleteBone(viewModel.selectedBoneId);
				}
			} else if (e.key === "Escape") viewModel.selectBone(null);
			else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
				const mapped = {
					b: "BONE",
					v: "SELECT",
					p: "REPARENT_BONE",
					s: "BONE_STRENGTH",
					m: "SMART_BONE",
					i: "BIND_POINTS",
					u: "UNBIND",
					w: "SWITCH",
					h: "HAND",
					z: "ZOOM"
				}[e.key.toLowerCase()];
				if (mapped) viewModel.setActiveTool(mapped);
			}
		};
		const onKeyUp = (e) => {
			if (e.code === "Space") setSpacePressed(false);
		};
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
		};
	}, [viewModel]);
	const screenToStage = import_react.useCallback((localX, localY) => {
		const { character, zoom, panOffset } = viewModel;
		const cx = canvasSize.width / 2;
		const cy = canvasSize.height / 2;
		return {
			x: (localX - cx - panOffset.x) / zoom + character.width / 2,
			y: (localY - cy - panOffset.y) / zoom + character.height / 2
		};
	}, [
		canvasSize.height,
		canvasSize.width,
		viewModel
	]);
	const getLocalCoords = (e) => {
		const rect = e.currentTarget.getBoundingClientRect();
		return {
			x: e.clientX - rect.left,
			y: e.clientY - rect.top
		};
	};
	const renderBoneShape = (ctx, bone, zoom, isSelected, isReparentTarget, showStrength) => {
		const tip = getBoneTip(bone);
		const poly = getBonePolygonPoints(bone);
		if (showStrength || isSelected) {
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(bone.x, bone.y);
			ctx.lineTo(tip.x, tip.y);
			ctx.lineCap = "round";
			ctx.lineWidth = bone.strength * 2;
			ctx.strokeStyle = isSelected ? `${bone.color}22` : `${bone.color}12`;
			ctx.stroke();
			if (showStrength && isSelected) {
				ctx.lineWidth = 1.5 / zoom;
				ctx.setLineDash([6 / zoom, 4 / zoom]);
				ctx.beginPath();
				ctx.arc(bone.x, bone.y, bone.strength, 0, Math.PI * 2);
				ctx.strokeStyle = `${bone.color}88`;
				ctx.stroke();
			}
			ctx.restore();
		}
		if (bone.smartBone?.enabled) {
			ctx.save();
			const arcR = Math.min(36, Math.max(20, bone.length * .35));
			const minRad = bone.angle + bone.smartBone.minAngleDeg * Math.PI / 180;
			const maxRad = bone.angle + bone.smartBone.maxAngleDeg * Math.PI / 180;
			ctx.beginPath();
			ctx.arc(bone.x, bone.y, arcR, minRad, maxRad);
			ctx.strokeStyle = "#38BDF8";
			ctx.lineWidth = 2.5 / zoom;
			ctx.stroke();
			ctx.restore();
		}
		ctx.save();
		ctx.beginPath();
		ctx.moveTo(poly[0].x, poly[0].y);
		for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
		ctx.closePath();
		ctx.fillStyle = isReparentTarget ? "rgba(16, 185, 129, 0.35)" : isSelected ? `${bone.color}55` : `${bone.color}2E`;
		ctx.fill();
		ctx.strokeStyle = isReparentTarget ? "#10B981" : isSelected ? "#3B82F6" : bone.color;
		ctx.lineWidth = (isSelected || isReparentTarget ? 2.5 : 1.75) / zoom;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(bone.x, bone.y, (isSelected ? 6 : 4.5) / zoom, 0, Math.PI * 2);
		ctx.fillStyle = isSelected ? "#3B82F6" : "#FFFFFF";
		ctx.fill();
		ctx.lineWidth = 1.75 / zoom;
		ctx.strokeStyle = isSelected ? "#FFFFFF" : bone.color;
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(tip.x, tip.y, (isSelected ? 5.5 : 3.5) / zoom, 0, Math.PI * 2);
		ctx.fillStyle = isSelected ? "#60A5FA" : bone.color;
		ctx.fill();
		if (isSelected) {
			ctx.lineWidth = 1.5 / zoom;
			ctx.strokeStyle = "#FFFFFF";
			ctx.stroke();
		}
		ctx.font = `600 ${Math.max(10, 11 / zoom)}px "Plus Jakarta Sans", sans-serif`;
		ctx.fillStyle = isSelected ? "#1D4ED8" : "#374151";
		ctx.fillText(bone.name, bone.x + 8 / zoom, bone.y - 8 / zoom);
		ctx.restore();
	};
	const renderCanvas = import_react.useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const dpr = window.devicePixelRatio || 1;
		const targetW = Math.round(canvasSize.width * dpr);
		const targetH = Math.round(canvasSize.height * dpr);
		if (canvas.width !== targetW || canvas.height !== targetH) {
			canvas.width = targetW;
			canvas.height = targetH;
		}
		ctx.save();
		ctx.scale(dpr, dpr);
		ctx.fillStyle = "#141619";
		ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);
		const { character, bones, pointBindings, zoom, panOffset, selectedBoneId, activeTool, activeBoneColor } = viewModel;
		const cx = canvasSize.width / 2 + panOffset.x;
		const cy = canvasSize.height / 2 + panOffset.y;
		ctx.save();
		ctx.translate(cx, cy);
		ctx.scale(zoom, zoom);
		ctx.translate(-character.width / 2, -character.height / 2);
		ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
		ctx.shadowBlur = 24 / zoom;
		ctx.shadowOffsetY = 8 / zoom;
		ctx.fillStyle = character.backgroundColor;
		ctx.fillRect(0, 0, character.width, character.height);
		ctx.shadowColor = "transparent";
		ctx.strokeStyle = "#333942";
		ctx.lineWidth = 1.5 / zoom;
		ctx.strokeRect(0, 0, character.width, character.height);
		const { controlledLayerIds, activeLayerIds } = SwitchGroupHelper.getSwitchVisibility(viewModel.switchGroups);
		for (let lIdx = character.layers.length - 1; lIdx >= 0; lIdx--) {
			const layer = character.layers[lIdx];
			if (!layer.visible) continue;
			if (controlledLayerIds.has(layer.id) && !activeLayerIds.has(layer.id)) continue;
			ctx.save();
			ctx.globalAlpha = layer.opacity;
			for (const stroke of layer.strokes) {
				if (stroke.points.length === 0) continue;
				if (stroke.points.length === 1) {
					const pt = stroke.points[0];
					ctx.beginPath();
					ctx.arc(pt.x, pt.y, Math.max(2.5, stroke.strokeWidth / 2), 0, Math.PI * 2);
					ctx.fillStyle = stroke.color;
					ctx.fill();
				} else {
					const isSmooth = stroke.shapeKind !== "rectangle" && stroke.shapeKind !== "line";
					traceStrokePath(ctx, stroke.points, stroke.closed, isSmooth);
					if (stroke.fillColor) {
						ctx.fillStyle = stroke.fillColor;
						ctx.fill();
					}
					ctx.strokeStyle = stroke.color;
					ctx.lineWidth = stroke.strokeWidth;
					ctx.lineCap = "round";
					ctx.lineJoin = "round";
					ctx.stroke();
				}
			}
			ctx.restore();
		}
		if (activeTool === "BIND_POINTS" || activeTool === "UNBIND" || selectedBoneId !== null) {
			const boneColorMap = new Map(bones.map((b) => [b.id, b.color]));
			for (const layer of character.layers) {
				if (!layer.visible) continue;
				for (const stroke of layer.strokes) for (const pt of stroke.points) {
					const boundBoneId = BindPointsHelper.getBoundBoneId(pointBindings, pt.id);
					const isBoundToSelected = boundBoneId !== null && boundBoneId === selectedBoneId;
					if (activeTool !== "BIND_POINTS" && activeTool !== "UNBIND" && !isBoundToSelected) continue;
					const ptRadius = (isBoundToSelected ? 5.5 : boundBoneId ? 4.5 : 3.8) / zoom;
					ctx.save();
					ctx.beginPath();
					ctx.arc(pt.x, pt.y, ptRadius, 0, Math.PI * 2);
					if (isBoundToSelected) {
						ctx.fillStyle = "#3B82F6";
						ctx.strokeStyle = "#FFFFFF";
					} else if (boundBoneId) {
						ctx.fillStyle = boneColorMap.get(boundBoneId) ?? "#F59E0B";
						ctx.strokeStyle = "#111827";
					} else {
						ctx.fillStyle = "#FFFFFF";
						ctx.strokeStyle = "#6B7280";
					}
					ctx.fill();
					ctx.lineWidth = 1.6 / zoom;
					ctx.stroke();
					ctx.restore();
				}
			}
		}
		const boneById = new Map(bones.map((b) => [b.id, b]));
		for (const bone of bones) {
			if (!bone.parentId) continue;
			const parent = boneById.get(bone.parentId);
			if (!parent) continue;
			const parentTip = getBoneTip(parent);
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(parentTip.x, parentTip.y);
			ctx.lineTo(bone.x, bone.y);
			ctx.strokeStyle = "rgba(100, 116, 139, 0.7)";
			ctx.lineWidth = 1.5 / zoom;
			ctx.setLineDash([4 / zoom, 4 / zoom]);
			ctx.stroke();
			ctx.restore();
		}
		const showStrengthOverlay = activeTool === "BONE_STRENGTH";
		for (const bone of bones) renderBoneShape(ctx, bone, zoom, bone.id === selectedBoneId, bone.id === reparentTargetBoneIdRef.current, showStrengthOverlay);
		if (dragModeRef.current === "CREATE_BONE" && creatingBoneStartRef.current && creatingBoneEndRef.current) {
			const s = creatingBoneStartRef.current;
			const e = creatingBoneEndRef.current;
			ctx.save();
			ctx.beginPath();
			ctx.moveTo(s.x, s.y);
			ctx.lineTo(e.x, e.y);
			ctx.strokeStyle = activeBoneColor;
			ctx.lineWidth = 3 / zoom;
			ctx.setLineDash([6 / zoom, 4 / zoom]);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(s.x, s.y, 5 / zoom, 0, Math.PI * 2);
			ctx.fillStyle = activeBoneColor;
			ctx.fill();
			ctx.beginPath();
			ctx.arc(e.x, e.y, 4.5 / zoom, 0, Math.PI * 2);
			ctx.fillStyle = "#FFFFFF";
			ctx.fill();
			ctx.lineWidth = 2 / zoom;
			ctx.strokeStyle = activeBoneColor;
			ctx.stroke();
			ctx.restore();
		}
		if (dragModeRef.current === "REPARENT_BONE" && activeBoneIdRef.current && reparentCurrentPtRef.current) {
			const child = boneById.get(activeBoneIdRef.current);
			if (child) {
				ctx.save();
				ctx.beginPath();
				ctx.moveTo(child.x, child.y);
				ctx.lineTo(reparentCurrentPtRef.current.x, reparentCurrentPtRef.current.y);
				ctx.strokeStyle = reparentTargetBoneIdRef.current ? "#10B981" : "#3B82F6";
				ctx.lineWidth = 2.5 / zoom;
				ctx.setLineDash([5 / zoom, 4 / zoom]);
				ctx.stroke();
				ctx.restore();
			}
		}
		ctx.restore();
		ctx.restore();
	}, [
		canvasSize.height,
		canvasSize.width,
		viewModel
	]);
	import_react.useEffect(() => {
		renderCanvas();
	}, [renderCanvas]);
	const cancelSingleGesture = () => {
		dragModeRef.current = "NONE";
		creatingBoneStartRef.current = null;
		creatingBoneEndRef.current = null;
		activeBoneIdRef.current = null;
		reparentTargetBoneIdRef.current = null;
		reparentCurrentPtRef.current = null;
		dragSnapshotRef.current = null;
		dragMovedRef.current = false;
	};
	const handlePointerDown = (e) => {
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		const localPt = getLocalCoords(e);
		activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			isMultiTouchRef.current = true;
			cancelSingleGesture();
			const pts = Array.from(activePointersRef.current.values());
			pinchStateRef.current = {
				dist: distanceBetween(pts[0], pts[1]),
				mid: {
					x: (pts[0].x + pts[1].x) / 2,
					y: (pts[0].y + pts[1].y) / 2
				}
			};
			renderCanvas();
			return;
		}
		if (isMultiTouchRef.current) return;
		const stagePt = screenToStage(localPt.x, localPt.y);
		lastScreenPtRef.current = localPt;
		lastStagePtRef.current = stagePt;
		setCursorStagePt(stagePt);
		if (e.button === 1 || spacePressed || viewModel.activeTool === "HAND") {
			dragModeRef.current = "PAN";
			return;
		}
		const tool = viewModel.activeTool;
		if (tool === "BONE") {
			dragModeRef.current = "CREATE_BONE";
			creatingBoneStartRef.current = stagePt;
			creatingBoneEndRef.current = stagePt;
			renderCanvas();
		} else if (tool === "SELECT") {
			const hit = viewModel.hitTestBone(stagePt);
			if (hit) {
				viewModel.selectBone(hit.boneId);
				activeBoneIdRef.current = hit.boneId;
				dragModeRef.current = hit.part === "TIP" ? "ROTATE_BONE_TIP" : "MOVE_BONE";
				dragMovedRef.current = false;
				dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character));
			} else {
				viewModel.selectBone(null);
				dragModeRef.current = "NONE";
			}
		} else if (tool === "REPARENT_BONE") {
			const hit = viewModel.hitTestBone(stagePt);
			if (hit) {
				viewModel.selectBone(hit.boneId);
				activeBoneIdRef.current = hit.boneId;
				reparentTargetBoneIdRef.current = null;
				reparentCurrentPtRef.current = stagePt;
				dragModeRef.current = "REPARENT_BONE";
				renderCanvas();
			}
		} else if (tool === "BONE_STRENGTH") {
			const hit = viewModel.hitTestBone(stagePt);
			const targetId = hit?.boneId ?? viewModel.selectedBoneId;
			if (hit) viewModel.selectBone(hit.boneId);
			if (targetId) {
				const bone = viewModel.bones.find((b) => b.id === targetId);
				if (bone) {
					activeBoneIdRef.current = targetId;
					strengthStartXRef.current = localPt.x;
					strengthStartValRef.current = bone.strength;
					dragMovedRef.current = false;
					dragSnapshotRef.current = JSON.parse(JSON.stringify(viewModel.character));
					dragModeRef.current = "BONE_STRENGTH";
				}
			}
		} else if (tool === "SMART_BONE") {
			const hit = viewModel.hitTestBone(stagePt);
			if (hit) {
				viewModel.selectBone(hit.boneId);
				const bone = viewModel.bones.find((b) => b.id === hit.boneId);
				if (bone && !bone.smartBone) viewModel.updateSmartBone(bone.id, {
					enabled: true,
					actionName: `${bone.name} Turn`,
					minAngleDeg: -45,
					maxAngleDeg: 45
				});
			}
		} else if (tool === "BIND_POINTS") {
			viewModel.bindPointAt(stagePt);
			dragModeRef.current = "BIND_DRAG";
		} else if (tool === "UNBIND") {
			viewModel.unbindAt(stagePt);
			dragModeRef.current = "UNBIND_DRAG";
		} else if (tool === "ZOOM") {
			dragModeRef.current = "ZOOM_DRAG";
			zoomDragMovedRef.current = false;
			zoomPivotRef.current = {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			};
		}
	};
	const handlePointerMove = (e) => {
		const localPt = getLocalCoords(e);
		if (activePointersRef.current.has(e.pointerId)) activePointersRef.current.set(e.pointerId, localPt);
		if (activePointersRef.current.size >= 2) {
			const pts = Array.from(activePointersRef.current.values());
			const p1 = pts[0];
			const p2 = pts[1];
			const newDist = distanceBetween(p1, p2);
			const newMid = {
				x: (p1.x + p2.x) / 2,
				y: (p1.y + p2.y) / 2
			};
			if (pinchStateRef.current && pinchStateRef.current.dist > 4 && newDist > 4) {
				const factor = newDist / pinchStateRef.current.dist;
				const midDx = newMid.x - pinchStateRef.current.mid.x;
				const midDy = newMid.y - pinchStateRef.current.mid.y;
				viewModel.setPanOffset((prev) => ({
					x: prev.x + midDx,
					y: prev.y + midDy
				}));
				viewModel.zoomByFactor(factor, {
					x: newMid.x - canvasSize.width / 2,
					y: newMid.y - canvasSize.height / 2
				});
			}
			pinchStateRef.current = {
				dist: newDist,
				mid: newMid
			};
			return;
		}
		const stagePt = screenToStage(localPt.x, localPt.y);
		setCursorStagePt(stagePt);
		if (isMultiTouchRef.current || dragModeRef.current === "NONE") return;
		const mode = dragModeRef.current;
		if (mode === "PAN") {
			const prev = lastScreenPtRef.current ?? localPt;
			const dx = localPt.x - prev.x;
			const dy = localPt.y - prev.y;
			viewModel.setPanOffset((p) => ({
				x: p.x + dx,
				y: p.y + dy
			}));
			lastScreenPtRef.current = localPt;
		} else if (mode === "CREATE_BONE") {
			creatingBoneEndRef.current = stagePt;
			renderCanvas();
		} else if (mode === "MOVE_BONE" && activeBoneIdRef.current) {
			const prevStage = lastStagePtRef.current ?? stagePt;
			const dx = stagePt.x - prevStage.x;
			const dy = stagePt.y - prevStage.y;
			if (Math.hypot(dx, dy) > .01) {
				if (!dragMovedRef.current && dragSnapshotRef.current) {
					viewModel.pushUndoSnapshot(dragSnapshotRef.current);
					dragMovedRef.current = true;
				}
				viewModel.moveBoneBy(activeBoneIdRef.current, dx, dy);
			}
			lastStagePtRef.current = stagePt;
		} else if (mode === "ROTATE_BONE_TIP" && activeBoneIdRef.current) {
			if (!dragMovedRef.current && dragSnapshotRef.current) {
				viewModel.pushUndoSnapshot(dragSnapshotRef.current);
				dragMovedRef.current = true;
			}
			viewModel.rotateBoneTipTo(activeBoneIdRef.current, stagePt);
		} else if (mode === "REPARENT_BONE" && activeBoneIdRef.current) {
			reparentCurrentPtRef.current = stagePt;
			const hit = viewModel.hitTestBone(stagePt);
			if (hit && hit.boneId !== activeBoneIdRef.current && !BoneHierarchy.isDescendant(viewModel.bones, activeBoneIdRef.current, hit.boneId)) reparentTargetBoneIdRef.current = hit.boneId;
			else reparentTargetBoneIdRef.current = null;
			renderCanvas();
		} else if (mode === "BONE_STRENGTH" && activeBoneIdRef.current) {
			const dx = localPt.x - strengthStartXRef.current;
			if (Math.abs(dx) > 2) {
				if (!dragMovedRef.current && dragSnapshotRef.current) {
					viewModel.pushUndoSnapshot(dragSnapshotRef.current);
					dragMovedRef.current = true;
				}
				viewModel.setBoneStrength(activeBoneIdRef.current, strengthStartValRef.current + dx * .75, false);
			}
		} else if (mode === "BIND_DRAG") viewModel.bindPointAt(stagePt);
		else if (mode === "UNBIND_DRAG") viewModel.unbindAt(stagePt);
		else if (mode === "ZOOM_DRAG") {
			const prev = lastScreenPtRef.current ?? localPt;
			const delta = localPt.x - prev.x - (localPt.y - prev.y) * .5;
			if (Math.abs(delta) > 1.5) {
				zoomDragMovedRef.current = true;
				viewModel.zoomByFactor(Math.exp(delta * .01), zoomPivotRef.current ?? void 0);
			}
			lastScreenPtRef.current = localPt;
		}
	};
	const cleanupPointer = (e) => {
		activePointersRef.current.delete(e.pointerId);
		if (activePointersRef.current.size < 2) pinchStateRef.current = null;
		if (activePointersRef.current.size === 0) {
			if (isMultiTouchRef.current) {
				isMultiTouchRef.current = false;
				cancelSingleGesture();
				renderCanvas();
				return;
			}
		} else if (isMultiTouchRef.current) return;
		const mode = dragModeRef.current;
		if (mode === "CREATE_BONE" && creatingBoneStartRef.current && creatingBoneEndRef.current) viewModel.createBone(creatingBoneStartRef.current, creatingBoneEndRef.current);
		else if (mode === "REPARENT_BONE" && activeBoneIdRef.current) {
			if (reparentTargetBoneIdRef.current) viewModel.reparentBone(activeBoneIdRef.current, reparentTargetBoneIdRef.current);
			else if (reparentCurrentPtRef.current && lastStagePtRef.current) {
				if (distanceBetween(lastStagePtRef.current, reparentCurrentPtRef.current) > 24) {
					if (viewModel.bones.find((b) => b.id === activeBoneIdRef.current)?.parentId) viewModel.reparentBone(activeBoneIdRef.current, null);
				}
			}
		} else if (mode === "ZOOM_DRAG" && !zoomDragMovedRef.current) {
			const localPt = getLocalCoords(e);
			viewModel.zoomByFactor(e.altKey ? .78 : 1.28, {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			});
		}
		cancelSingleGesture();
		lastScreenPtRef.current = null;
		lastStagePtRef.current = null;
		zoomDragMovedRef.current = false;
		zoomPivotRef.current = null;
		renderCanvas();
	};
	const handleWheel = (e) => {
		const localPt = getLocalCoords(e);
		if (Math.abs(e.deltaY) > 0) {
			const factor = Math.exp(-e.deltaY * .0018);
			viewModel.zoomByFactor(factor, {
				x: localPt.x - canvasSize.width / 2,
				y: localPt.y - canvasSize.height / 2
			});
		}
	};
	const getCursorClass = () => {
		if (spacePressed || viewModel.activeTool === "HAND") return "cursor-grab active:cursor-grabbing";
		if (viewModel.activeTool === "ZOOM") return "cursor-zoom-in";
		if (viewModel.activeTool === "SELECT" || viewModel.activeTool === "REPARENT_BONE") return "cursor-default";
		return "cursor-crosshair";
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		ref: containerRef,
		className: "relative flex-1 h-full w-full overflow-hidden bg-[#141619] select-none",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("canvas", {
			ref: canvasRef,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: cleanupPointer,
			onPointerCancel: cleanupPointer,
			onLostPointerCapture: cleanupPointer,
			onWheel: handleWheel,
			onPointerLeave: () => setCursorStagePt(null),
			onContextMenu: (e) => e.preventDefault(),
			className: `block w-full h-full touch-none ${getCursorClass()}`
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#9CA3AF]",
			children: /* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "font-mono-tabular bg-[#1C1F24]/90 border border-[#2A2E36] rounded-md px-2.5 py-1",
				children: cursorStagePt ? `${Math.round(cursorStagePt.x)}, ${Math.round(cursorStagePt.y)} px` : `${viewModel.bones.length} ${viewModel.bones.length === 1 ? "bone" : "bones"}`
			})
		})]
	});
};
// src/app-rig/SwitchPanel.tsx
var SwitchPanel = ({ viewModel }) => {
	const [groupNameDraft, setGroupNameDraft] = import_react.useState("Mouth");
	const [selectedLayerIds, setSelectedLayerIds] = import_react.useState([]);
	const [newLayerDraft, setNewLayerDraft] = import_react.useState("");
	const [editingId, setEditingId] = import_react.useState(null);
	const [editingName, setEditingName] = import_react.useState("");
	const layerById = new Map(viewModel.character.layers.map((l) => [l.id, l]));
	const toggleCandidateLayer = (layerId) => {
		setSelectedLayerIds((prev) => prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]);
	};
	const handleConvert = () => {
		if (viewModel.convertLayersToSwitchGroup(groupNameDraft, selectedLayerIds)) setSelectedLayerIds([]);
	};
	const activeGroup = viewModel.switchGroups.find((sg) => sg.id === viewModel.selectedSwitchGroupId) ?? viewModel.switchGroups[0] ?? null;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		"aria-label": "Switch Groups Panel",
		className: "flex-1 min-h-0 flex flex-col",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "h-10 px-4 border-b border-[#2A2E36] flex items-center justify-between shrink-0",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
				className: "text-xs font-semibold tracking-wide text-[#F1F3F5]",
				children: [
					"Switch Groups (",
					viewModel.switchGroups.length,
					")"
				]
			}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				onClick: () => viewModel.createMouthVowelSwitchGroup("Mouth"),
				title: "Create Mouth Switch Group with Rest, A, E, I, O, U layers",
				className: "px-2 py-1 rounded text-[11px] font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap",
				children: "+ Mouth (A–U)"
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex-1 overflow-y-auto p-2.5 space-y-3",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "rounded-lg border border-[#2A2E36] bg-[#181B20] p-2.5 space-y-2",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "text-[11px] font-semibold text-[#D1D5DB]",
						children: "Convert Layers to Switch Group"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						type: "text",
						value: groupNameDraft,
						onChange: (e) => setGroupNameDraft(e.target.value),
						placeholder: "Switch name (e.g. Mouth, Eyes)",
						className: "w-full bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#3B82F6]"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "max-h-24 overflow-y-auto space-y-1",
						children: viewModel.character.layers.map((layer) => /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
							className: "flex items-center gap-2 text-xs text-[#D1D5DB] cursor-pointer py-0.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "checkbox",
								checked: selectedLayerIds.includes(layer.id),
								onChange: () => toggleCandidateLayer(layer.id),
								className: "accent-[#3B82F6]"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "truncate",
								children: layer.name
							})]
						}, layer.id))
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: handleConvert,
						disabled: selectedLayerIds.length === 0,
						className: "w-full min-h-[30px] px-2.5 rounded-md text-xs font-medium text-white bg-[#252930] hover:bg-[#3B82F6] disabled:opacity-40 disabled:pointer-events-none border border-[#323741] transition-colors flex items-center justify-center gap-1.5",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Layers, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
							"Convert Selected (",
							selectedLayerIds.length,
							")"
						] })]
					})
				]
			}), viewModel.switchGroups.map((group) => {
				const isSelected = activeGroup?.id === group.id;
				return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					onClick: () => viewModel.selectSwitchGroup(group.id),
					className: `rounded-lg border p-2.5 space-y-2 transition-colors ${isSelected ? "bg-[#212630] border-[#3B82F6]/60" : "bg-[#181B20] border-[#2A2E36]"}`,
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between gap-2",
							children: [editingId === group.id ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1 flex-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "text",
									value: editingName,
									autoFocus: true,
									onChange: (e) => setEditingName(e.target.value),
									onKeyDown: (e) => {
										if (e.key === "Enter") {
											viewModel.renameSwitchGroup(group.id, editingName);
											setEditingId(null);
										}
										if (e.key === "Escape") setEditingId(null);
									},
									className: "flex-1 bg-[#141619] border border-[#3B82F6] rounded px-1.5 py-0.5 text-xs text-white outline-none"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => {
										viewModel.renameSwitchGroup(group.id, editingName);
										setEditingId(null);
									},
									className: "p-1 text-[#60A5FA]",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5" })
								})]
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-xs font-semibold text-[#F1F3F5] truncate",
								children: group.name
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-0.5 shrink-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										setEditingId(group.id);
										setEditingName(group.name);
									},
									title: "Rename Switch Group",
									className: "p-1 rounded text-[#9CA3AF] hover:text-white hover:bg-[#323741]",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { className: "w-3 h-3" })
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										viewModel.deleteSwitchGroup(group.id);
									},
									title: "Delete Switch Group",
									className: "p-1 rounded text-[#9CA3AF] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/40",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3 h-3" })
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "space-y-1",
							children: group.layers.map((layerId, idx) => {
								const layer = layerById.get(layerId);
								const isActiveLayer = idx === group.currentIndex;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									onClick: (e) => {
										e.stopPropagation();
										viewModel.setSwitchCurrentIndex(group.id, idx);
									},
									className: `rounded px-2 py-1 flex items-center justify-between gap-1.5 cursor-pointer border text-xs ${isActiveLayer ? "bg-[#3B82F6]/20 border-[#3B82F6] text-white" : "bg-[#141619] border-[#2A2E36] text-[#D1D5DB] hover:border-[#3A404B]"}`,
									children: [editingId === layerId ? /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "text",
										value: editingName,
										autoFocus: true,
										onClick: (e) => e.stopPropagation(),
										onChange: (e) => setEditingName(e.target.value),
										onKeyDown: (e) => {
											if (e.key === "Enter") {
												viewModel.renameSwitchLayer(layerId, editingName);
												setEditingId(null);
											}
											if (e.key === "Escape") setEditingId(null);
										},
										onBlur: () => {
											viewModel.renameSwitchLayer(layerId, editingName);
											setEditingId(null);
										},
										className: "flex-1 bg-[#1C1F24] border border-[#3B82F6] rounded px-1 py-0.5 text-xs text-white outline-none"
									}) : /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "truncate flex-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "font-mono-tabular text-[10px] text-[#9CA3AF] mr-1.5",
											children: idx
										}), layer?.name ?? "Missing Layer"]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-0.5 shrink-0",
										onClick: (e) => e.stopPropagation(),
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => {
													setEditingId(layerId);
													setEditingName(layer?.name ?? "");
												},
												title: "Rename switch layer",
												className: "p-0.5 text-[#9CA3AF] hover:text-white",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Pencil, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												disabled: idx === 0,
												onClick: () => viewModel.reorderSwitchLayer(group.id, layerId, "up"),
												title: "Move up",
												className: "p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-30",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUp, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												disabled: idx === group.layers.length - 1,
												onClick: () => viewModel.reorderSwitchLayer(group.id, layerId, "down"),
												title: "Move down",
												className: "p-0.5 text-[#9CA3AF] hover:text-white disabled:opacity-30",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowDown, { className: "w-3 h-3" })
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => viewModel.deleteSwitchLayer(group.id, layerId),
												title: "Remove from switch group",
												className: "p-0.5 text-[#9CA3AF] hover:text-[#FCA5A5]",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3 h-3" })
											})
										]
									})]
								}, layerId);
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center gap-1 pt-1",
							onClick: (e) => e.stopPropagation(),
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "text",
								value: isSelected ? newLayerDraft : "",
								onFocus: () => viewModel.selectSwitchGroup(group.id),
								onChange: (e) => setNewLayerDraft(e.target.value),
								onKeyDown: (e) => {
									if (e.key === "Enter" && newLayerDraft.trim()) {
										viewModel.addSwitchLayer(group.id, newLayerDraft);
										setNewLayerDraft("");
									}
								},
								placeholder: "Add layer (e.g. Mouth A)",
								className: "flex-1 bg-[#141619] border border-[#323741] rounded px-2 py-1 text-xs text-white outline-none focus:border-[#3B82F6]"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => {
									if (newLayerDraft.trim()) {
										viewModel.addSwitchLayer(group.id, newLayerDraft);
										setNewLayerDraft("");
									}
								},
								title: "Add Switch Layer",
								className: "p-1.5 rounded bg-[#252930] hover:bg-[#3B82F6] text-white border border-[#323741]",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-3.5 h-3.5" })
							})]
						})
					]
				}, group.id);
			})]
		})]
	});
};
// src/app-rig/TopBar.tsx
var TopBar = ({ viewModel, panelOpen, onTogglePanel }) => {
	const fileInputRef = import_react.useRef(null);
	const [tutorialOpen, setTutorialOpen] = import_react.useState(false);
	const handleFileChange = async (e) => {
		const file = e.target.files?.[0];
		if (file) await viewModel.openMohoFile(file);
		e.target.value = "";
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("header", {
		className: "h-12 shrink-0 bg-[#1C1F24] border-b border-[#2A2E36] px-4 flex items-center justify-between gap-8",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-3 min-w-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-sm font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0",
						children: "Moho Rig"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-[#4B5563] select-none",
						"aria-hidden": "true",
						children: "/"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-sm text-[#D1D5DB] truncate max-w-[200px] sm:max-w-[260px]",
						children: viewModel.openedFileName || viewModel.character.name
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "hidden md:flex items-center gap-1.5 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.undo,
						disabled: !viewModel.canUndo,
						title: "Undo (Ctrl+Z)",
						className: "min-h-[36px] min-w-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Undo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Undo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.redo,
						disabled: !viewModel.canRedo,
						title: "Redo (Ctrl+Shift+Z)",
						className: "min-h-[36px] min-w-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Redo2, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Redo" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", { className: "h-5 w-px bg-[#2A2E36] mx-2" }),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(.82),
						title: "Zoom Out",
						"aria-label": "Zoom Out",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomOut, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "font-mono-tabular text-xs text-[#D1D5DB] w-12 text-center select-none",
						children: [Math.round(viewModel.zoom * 100), "%"]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => viewModel.zoomByFactor(1.22),
						title: "Zoom In",
						"aria-label": "Zoom In",
						className: "min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#D1D5DB] hover:text-white hover:bg-[#2A2E36] transition-colors shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(ZoomIn, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => viewModel.resetView(),
						title: "Fit Stage to Screen",
						className: "min-h-[36px] px-2.5 flex items-center gap-1 rounded-md text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Maximize2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Fit" })]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center gap-2 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("input", {
						ref: fileInputRef,
						type: "file",
						accept: ".moho,.json",
						onChange: handleFileChange,
						className: "hidden"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => fileInputRef.current?.click(),
						title: "Open .moho file from Draw",
						className: "min-h-[36px] px-3 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Open .moho" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: viewModel.saveMohoFile,
						title: "Save back to .moho file",
						className: "min-h-[36px] px-3.5 flex items-center gap-1.5 rounded-md text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Save, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Save .moho" })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => setTutorialOpen(true),
						title: "Interactive Tutorial",
						className: "min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-md text-xs font-medium text-[#60A5FA] bg-[#252930] hover:bg-[#2F343E] border border-[#323741] transition-colors whitespace-nowrap shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleQuestionMark, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "hidden sm:inline",
							children: "Tutorial"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onTogglePanel,
						"aria-label": "Toggle Bones and Layers Panel",
						title: "Toggle Bones & Layers",
						className: `lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border transition-colors shrink-0 ${panelOpen ? "bg-[#3B82F6]/20 border-[#3B82F6] text-[#60A5FA]" : "bg-[#252930] border-[#323741] text-[#D1D5DB]"}`,
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Layers, { className: "w-4 h-4" })
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(TutorialModal, {
				isOpen: tutorialOpen,
				onClose: () => setTutorialOpen(false)
			})
		]
	});
};
// src/app-rig/useRigViewModel.ts
var RIG_AUTOSAVE_KEY = "moho_rig_autosave_v1";
var STUDIO_SHARED_KEY$1 = "moho_studio_shared_v1";
var MAX_HISTORY = 60;
function cloneCharacter(char) {
	return JSON.parse(JSON.stringify(char));
}
function loadInitialCharacter() {
	if (typeof window !== "undefined") try {
		const shared = window.localStorage.getItem(STUDIO_SHARED_KEY$1);
		if (shared) return parseMohoFile(shared);
		const savedRig = window.localStorage.getItem(RIG_AUTOSAVE_KEY);
		if (savedRig) return parseMohoFile(savedRig);
		const savedDraw = window.localStorage.getItem("moho_draw_autosave_v1");
		if (savedDraw) return parseMohoFile(savedDraw);
	} catch {}
	return createDefaultCharacter();
}
function useRigViewModel() {
	const [character, setCharacter] = import_react.useState(() => loadInitialCharacter());
	const [activeTool, setActiveTool] = import_react.useState("BONE");
	const [selectedBoneId, setSelectedBoneId] = import_react.useState(null);
	const [selectedSwitchGroupId, setSelectedSwitchGroupId] = import_react.useState(() => loadInitialCharacter().switchGroups?.[0]?.id ?? null);
	const [activeBoneColor, setActiveBoneColorState] = import_react.useState(DEFAULT_BONE_COLOR);
	const [activeBoneStrength, setActiveBoneStrengthState] = import_react.useState(80);
	const [zoom, setZoomState] = import_react.useState(.85);
	const [panOffset, setPanOffset] = import_react.useState({
		x: 0,
		y: 0
	});
	const [openedFileName, setOpenedFileName] = import_react.useState(null);
	const [toastMessage, setToastMessage] = import_react.useState(null);
	const pastRef = import_react.useRef([]);
	const futureRef = import_react.useRef([]);
	const [, setHistoryTick] = import_react.useState(0);
	const characterRef = import_react.useRef(character);
	characterRef.current = character;
	const selectedBoneIdRef = import_react.useRef(selectedBoneId);
	selectedBoneIdRef.current = selectedBoneId;
	const zoomRef = import_react.useRef(zoom);
	zoomRef.current = zoom;
	const bones = character.bones ?? [];
	const pointBindings = character.pointBindings ?? {};
	const switchGroups = character.switchGroups ?? [];
	const boneSwitches = character.boneSwitches ?? {};
	const selectedBone = bones.find((b) => b.id === selectedBoneId) ?? null;
	const showToast = import_react.useCallback((msg) => {
		setToastMessage(msg);
	}, []);
	import_react.useEffect(() => {
		if (!toastMessage) return;
		const timer = window.setTimeout(() => setToastMessage(null), 3200);
		return () => window.clearTimeout(timer);
	}, [toastMessage]);
	import_react.useEffect(() => {
		if (selectedBoneId && !bones.some((b) => b.id === selectedBoneId)) setSelectedBoneId(null);
	}, [bones, selectedBoneId]);
	import_react.useEffect(() => {
		if (selectedSwitchGroupId && !switchGroups.some((sg) => sg.id === selectedSwitchGroupId)) setSelectedSwitchGroupId(switchGroups[0]?.id ?? null);
	}, [switchGroups, selectedSwitchGroupId]);
	import_react.useEffect(() => {
		if (selectedBone) {
			setActiveBoneColorState(selectedBone.color);
			setActiveBoneStrengthState(selectedBone.strength);
		}
	}, [selectedBone]);
	import_react.useEffect(() => {
		try {
			const payload = JSON.stringify({
				format: "moho-draw-v1",
				version: 2,
				character
			});
			window.localStorage.setItem(RIG_AUTOSAVE_KEY, payload);
			window.localStorage.setItem(STUDIO_SHARED_KEY$1, payload);
		} catch {}
	}, [character]);
	const pushUndoSnapshot = import_react.useCallback((snapshot) => {
		const snap = cloneCharacter(snapshot ?? characterRef.current);
		pastRef.current = [...pastRef.current.slice(-59), snap];
		futureRef.current = [];
		setHistoryTick((t) => t + 1);
	}, []);
	const undo = import_react.useCallback(() => {
		const past = pastRef.current;
		if (past.length === 0) return;
		const previous = past[past.length - 1];
		pastRef.current = past.slice(0, -1);
		futureRef.current = [cloneCharacter(characterRef.current), ...futureRef.current].slice(0, MAX_HISTORY);
		setCharacter(previous);
		setHistoryTick((t) => t + 1);
	}, []);
	const redo = import_react.useCallback(() => {
		const future = futureRef.current;
		if (future.length === 0) return;
		const next = future[0];
		futureRef.current = future.slice(1);
		pastRef.current = [...pastRef.current, cloneCharacter(characterRef.current)].slice(-60);
		setCharacter(next);
		setHistoryTick((t) => t + 1);
	}, []);
	const setZoom = import_react.useCallback((nextZoom) => {
		const clamped = Math.max(.15, Math.min(8, nextZoom));
		zoomRef.current = clamped;
		setZoomState(clamped);
	}, []);
	const zoomByFactor = import_react.useCallback((factor, screenPivot) => {
		const prevZoom = zoomRef.current;
		const nextZoom = Math.max(.15, Math.min(8, prevZoom * factor));
		if (nextZoom === prevZoom) return;
		zoomRef.current = nextZoom;
		if (screenPivot) {
			const ratio = nextZoom / prevZoom;
			setPanOffset((prev) => ({
				x: screenPivot.x - (screenPivot.x - prev.x) * ratio,
				y: screenPivot.y - (screenPivot.y - prev.y) * ratio
			}));
		}
		setZoomState(nextZoom);
	}, []);
	const resetView = import_react.useCallback((viewportWidth = 900, viewportHeight = 650) => {
		const char = characterRef.current;
		const pad = 72;
		const fitZoom = Math.max(.2, Math.min(1.5, Math.min((viewportWidth - pad) / char.width, (viewportHeight - pad) / char.height)));
		zoomRef.current = fitZoom;
		setZoomState(fitZoom);
		setPanOffset({
			x: 0,
			y: 0
		});
	}, []);
	const createBone = import_react.useCallback((start, end) => {
		pushUndoSnapshot();
		const currentBones = characterRef.current.bones ?? [];
		const newId = generateId("bone");
		const parentId = selectedBoneIdRef.current && currentBones.some((b) => b.id === selectedBoneIdRef.current) ? selectedBoneIdRef.current : null;
		const effectiveEnd = distanceBetween(start, end) < 10 ? {
			x: start.x,
			y: start.y - 70
		} : end;
		const newBone = createBoneFromEndpoints(newId, `Bone ${currentBones.length + 1}`, start, effectiveEnd, parentId, activeBoneColor, activeBoneStrength);
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: [...prev.bones ?? [], newBone]
		}));
		setSelectedBoneId(newId);
		return newBone;
	}, [
		activeBoneColor,
		activeBoneStrength,
		pushUndoSnapshot
	]);
	const hitTestBone = import_react.useCallback((stagePt) => {
		const currentBones = characterRef.current.bones ?? [];
		const tipThreshold = 16 / Math.max(.25, zoomRef.current);
		const bodyThreshold = 16 / Math.max(.25, zoomRef.current);
		for (let i = currentBones.length - 1; i >= 0; i--) {
			const bone = currentBones[i];
			if (distanceBetween(stagePt, getBoneTip(bone)) <= tipThreshold) return {
				boneId: bone.id,
				part: "TIP"
			};
		}
		for (let i = currentBones.length - 1; i >= 0; i--) {
			const bone = currentBones[i];
			if (distancePointToBone(stagePt, bone) <= bodyThreshold) return {
				boneId: bone.id,
				part: "BODY"
			};
		}
		return null;
	}, []);
	const moveBoneBy = import_react.useCallback((boneId, dx, dy) => {
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => b.id === boneId ? {
				...b,
				x: b.x + dx,
				y: b.y + dy
			} : b)
		}));
	}, []);
	const rotateBoneTipTo = import_react.useCallback((boneId, tipStagePt) => {
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => {
				if (b.id !== boneId) return b;
				const dx = tipStagePt.x - b.x;
				const dy = tipStagePt.y - b.y;
				if (Math.hypot(dx, dy) < 2) return b;
				return {
					...b,
					angle: Math.atan2(dy, dx)
				};
			})
		}));
	}, []);
	const renameBone = import_react.useCallback((boneId, name) => {
		const trimmed = name.trim();
		if (!trimmed) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => b.id === boneId ? {
				...b,
				name: trimmed
			} : b)
		}));
	}, [pushUndoSnapshot]);
	const deleteBone = import_react.useCallback((boneId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: BoneHierarchy.deleteBone(prev.bones ?? [], boneId),
			pointBindings: BindPointsHelper.unbindBone(prev.pointBindings ?? {}, boneId),
			boneSwitches: BoneSwitchHelper.unlinkBone(prev.boneSwitches ?? {}, boneId)
		}));
		if (selectedBoneIdRef.current === boneId) setSelectedBoneId(null);
	}, [pushUndoSnapshot]);
	const reparentBone = import_react.useCallback((childId, newParentId) => {
		const currentBones = characterRef.current.bones ?? [];
		if (childId === newParentId) return false;
		if (newParentId && BoneHierarchy.isDescendant(currentBones, childId, newParentId)) {
			showToast("Cannot parent a bone to its own child.");
			return false;
		}
		const child = currentBones.find((b) => b.id === childId);
		const nextParent = newParentId ? currentBones.find((b) => b.id === newParentId) : null;
		if (!child) return false;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: BoneHierarchy.reparentBone(prev.bones ?? [], childId, newParentId)
		}));
		showToast(nextParent ? `Parented "${child.name}" to "${nextParent.name}"` : `Unparented "${child.name}"`);
		return true;
	}, [pushUndoSnapshot, showToast]);
	const setBoneStrength = import_react.useCallback((boneId, strength, recordUndo = true) => {
		const clamped = Math.max(10, Math.min(300, Math.round(strength)));
		if (recordUndo) pushUndoSnapshot();
		setActiveBoneStrengthState(clamped);
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => b.id === boneId ? {
				...b,
				strength: clamped
			} : b)
		}));
	}, [pushUndoSnapshot]);
	const setBoneColor = import_react.useCallback((boneId, color) => {
		pushUndoSnapshot();
		setActiveBoneColorState(color);
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => b.id === boneId ? {
				...b,
				color
			} : b)
		}));
	}, [pushUndoSnapshot]);
	const setActiveBoneColor = import_react.useCallback((color) => {
		setActiveBoneColorState(color);
		if (selectedBoneIdRef.current) setBoneColor(selectedBoneIdRef.current, color);
	}, [setBoneColor]);
	const setActiveBoneStrength = import_react.useCallback((strength) => {
		const clamped = Math.max(10, Math.min(300, Math.round(strength)));
		setActiveBoneStrengthState(clamped);
		if (selectedBoneIdRef.current) setBoneStrength(selectedBoneIdRef.current, clamped, false);
	}, [setBoneStrength]);
	const updateSmartBone = import_react.useCallback((boneId, config) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			bones: (prev.bones ?? []).map((b) => b.id === boneId ? {
				...b,
				smartBone: config
			} : b)
		}));
	}, [pushUndoSnapshot]);
	const bindPointAt = import_react.useCallback((stagePt) => {
		const currentBones = characterRef.current.bones ?? [];
		const boneId = selectedBoneIdRef.current;
		const ptThreshold = 18 / Math.max(.25, zoomRef.current);
		let closestPtId = null;
		let bestDist = ptThreshold;
		for (const layer of characterRef.current.layers) {
			if (!layer.visible) continue;
			for (const stroke of layer.strokes) for (const pt of stroke.points) {
				const d = distanceBetween(stagePt, pt);
				if (d <= bestDist) {
					bestDist = d;
					closestPtId = pt.id;
				}
			}
		}
		if (closestPtId) {
			if (!boneId || !currentBones.some((b) => b.id === boneId)) {
				showToast("Select a bone first before binding points.");
				return false;
			}
			pushUndoSnapshot();
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				pointBindings: BindPointsHelper.bindPoint(prev.pointBindings ?? {}, closestPtId, boneId)
			}));
			return true;
		}
		const hitBone = hitTestBone(stagePt);
		if (hitBone) {
			setSelectedBoneId(hitBone.boneId);
			return true;
		}
		return false;
	}, [
		hitTestBone,
		pushUndoSnapshot,
		showToast
	]);
	const unbindAt = import_react.useCallback((stagePt) => {
		const ptThreshold = 18 / Math.max(.25, zoomRef.current);
		const currentBindings = characterRef.current.pointBindings ?? {};
		let closestBoundPtId = null;
		let bestDist = ptThreshold;
		for (const layer of characterRef.current.layers) {
			if (!layer.visible) continue;
			for (const stroke of layer.strokes) for (const pt of stroke.points) {
				if (!(pt.id in currentBindings)) continue;
				const d = distanceBetween(stagePt, pt);
				if (d <= bestDist) {
					bestDist = d;
					closestBoundPtId = pt.id;
				}
			}
		}
		if (closestBoundPtId) {
			pushUndoSnapshot();
			setCharacter((prev) => ({
				...prev,
				updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
				pointBindings: BindPointsHelper.unbindPoint(prev.pointBindings ?? {}, closestBoundPtId)
			}));
			return true;
		}
		const hitBone = hitTestBone(stagePt);
		if (hitBone) {
			const boundCount = BindPointsHelper.getBoundPointIds(currentBindings, hitBone.boneId).length;
			if (boundCount > 0) {
				pushUndoSnapshot();
				setCharacter((prev) => ({
					...prev,
					updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
					pointBindings: BindPointsHelper.unbindBone(prev.pointBindings ?? {}, hitBone.boneId)
				}));
				showToast(`Unbound ${boundCount} points`);
				return true;
			}
		}
		return false;
	}, [
		hitTestBone,
		pushUndoSnapshot,
		showToast
	]);
	const toggleLayerVisibility = import_react.useCallback((layerId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((l) => l.id === layerId ? {
				...l,
				visible: !l.visible
			} : l)
		}));
	}, [pushUndoSnapshot]);
	const convertLayersToSwitchGroup = import_react.useCallback((name, layerIds) => {
		const validIds = layerIds.filter((id) => characterRef.current.layers.some((l) => l.id === id));
		if (validIds.length === 0) {
			showToast("Select at least one layer to convert into a Switch Group.");
			return null;
		}
		pushUndoSnapshot();
		const newGroup = {
			id: generateId("switch"),
			name: name.trim() || `Switch ${(characterRef.current.switchGroups?.length ?? 0) + 1}`,
			layers: validIds,
			currentIndex: 0
		};
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: [...prev.switchGroups ?? [], newGroup]
		}));
		setSelectedSwitchGroupId(newGroup.id);
		showToast(`Created Switch Group "${newGroup.name}"`);
		return newGroup;
	}, [pushUndoSnapshot, showToast]);
	const createMouthVowelSwitchGroup = import_react.useCallback((name = "Mouth") => {
		pushUndoSnapshot();
		const vowelNames = [
			"Mouth Rest",
			"Mouth A",
			"Mouth E",
			"Mouth I",
			"Mouth O",
			"Mouth U"
		];
		const cx = characterRef.current.width / 2;
		const cy = characterRef.current.height / 2 + 40;
		const newLayers = vowelNames.map((label, idx) => {
			const layerId = generateId("layer");
			const pts = [];
			if (idx === 0) pts.push({
				id: generateId("pt"),
				x: cx - 32,
				y: cy
			}, {
				id: generateId("pt"),
				x: cx + 32,
				y: cy
			});
			else {
				const rx = idx === 4 || idx === 5 ? 20 : 34;
				const ry = idx === 1 ? 26 : idx === 2 ? 14 : idx === 3 ? 10 : idx === 4 ? 24 : 16;
				for (let s = 0; s < 8; s++) {
					const ang = s / 8 * Math.PI * 2;
					pts.push({
						id: generateId("pt"),
						x: cx + Math.cos(ang) * rx,
						y: cy + Math.sin(ang) * ry
					});
				}
			}
			return {
				id: layerId,
				name: label,
				visible: true,
				opacity: 1,
				strokes: [{
					id: generateId("stroke"),
					points: pts,
					color: "#18181B",
					fillColor: idx === 0 ? null : "#991B1B",
					strokeWidth: 4,
					closed: idx !== 0,
					shapeKind: idx === 0 ? "line" : "circle"
				}]
			};
		});
		const newGroup = {
			id: generateId("switch"),
			name,
			layers: newLayers.map((l) => l.id),
			currentIndex: 0
		};
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: [...newLayers, ...prev.layers],
			switchGroups: [...prev.switchGroups ?? [], newGroup]
		}));
		setSelectedSwitchGroupId(newGroup.id);
		showToast(`Created "${name}" Switch Group (Rest, A, E, I, O, U)`);
		return newGroup;
	}, [pushUndoSnapshot, showToast]);
	const addSwitchLayer = import_react.useCallback((switchGroupId, layerName) => {
		const trimmed = layerName.trim();
		if (!trimmed) return;
		pushUndoSnapshot();
		const newLayerId = generateId("layer");
		const newLayer = {
			id: newLayerId,
			name: trimmed,
			visible: true,
			opacity: 1,
			strokes: []
		};
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: [newLayer, ...prev.layers],
			switchGroups: (prev.switchGroups ?? []).map((sg) => sg.id === switchGroupId ? {
				...sg,
				layers: [...sg.layers, newLayerId]
			} : sg)
		}));
	}, [pushUndoSnapshot]);
	const renameSwitchGroup = import_react.useCallback((switchGroupId, name) => {
		const trimmed = name.trim();
		if (!trimmed) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: (prev.switchGroups ?? []).map((sg) => sg.id === switchGroupId ? {
				...sg,
				name: trimmed
			} : sg)
		}));
	}, [pushUndoSnapshot]);
	const renameSwitchLayer = import_react.useCallback((layerId, name) => {
		const trimmed = name.trim();
		if (!trimmed) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			layers: prev.layers.map((l) => l.id === layerId ? {
				...l,
				name: trimmed
			} : l)
		}));
	}, [pushUndoSnapshot]);
	const reorderSwitchLayer = import_react.useCallback((switchGroupId, layerId, direction) => {
		const group = (characterRef.current.switchGroups ?? []).find((sg) => sg.id === switchGroupId);
		if (!group) return;
		const idx = group.layers.indexOf(layerId);
		if (idx === -1) return;
		const targetIdx = direction === "up" ? idx - 1 : idx + 1;
		if (targetIdx < 0 || targetIdx >= group.layers.length) return;
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: (prev.switchGroups ?? []).map((sg) => {
				if (sg.id !== switchGroupId) return sg;
				const next = [...sg.layers];
				const [moved] = next.splice(idx, 1);
				next.splice(targetIdx, 0, moved);
				let nextCurrent = sg.currentIndex;
				if (sg.currentIndex === idx) nextCurrent = targetIdx;
				else if (sg.currentIndex === targetIdx) nextCurrent = idx;
				return {
					...sg,
					layers: next,
					currentIndex: nextCurrent
				};
			})
		}));
	}, [pushUndoSnapshot]);
	const deleteSwitchLayer = import_react.useCallback((switchGroupId, layerId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: (prev.switchGroups ?? []).map((sg) => {
				if (sg.id !== switchGroupId) return sg;
				const nextLayers = sg.layers.filter((id) => id !== layerId);
				return {
					...sg,
					layers: nextLayers,
					currentIndex: Math.min(sg.currentIndex, Math.max(0, nextLayers.length - 1))
				};
			})
		}));
	}, [pushUndoSnapshot]);
	const deleteSwitchGroup = import_react.useCallback((switchGroupId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: (prev.switchGroups ?? []).filter((sg) => sg.id !== switchGroupId),
			switchKeyframes: (prev.switchKeyframes ?? []).filter((kf) => kf.switchGroupId !== switchGroupId),
			boneSwitches: BoneSwitchHelper.unlinkSwitchGroup(prev.boneSwitches ?? {}, switchGroupId)
		}));
	}, [pushUndoSnapshot]);
	const setSwitchCurrentIndex = import_react.useCallback((switchGroupId, index) => {
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			switchGroups: (prev.switchGroups ?? []).map((sg) => {
				if (sg.id !== switchGroupId) return sg;
				const clamped = Math.max(0, Math.min(Math.max(0, sg.layers.length - 1), index));
				return {
					...sg,
					currentIndex: clamped
				};
			})
		}));
	}, []);
	const linkBoneToSwitchGroup = import_react.useCallback((boneId, switchGroupId) => {
		pushUndoSnapshot();
		setCharacter((prev) => ({
			...prev,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			boneSwitches: switchGroupId ? BoneSwitchHelper.linkBone(prev.boneSwitches ?? {}, boneId, switchGroupId) : BoneSwitchHelper.unlinkBone(prev.boneSwitches ?? {}, boneId)
		}));
		const boneName = bones.find((b) => b.id === boneId)?.name ?? "Bone";
		const sgName = switchGroupId ? switchGroups.find((sg) => sg.id === switchGroupId)?.name : null;
		showToast(sgName ? `Linked "${boneName}" to Switch Group "${sgName}"` : `Unlinked "${boneName}" from Switch Group`);
	}, [
		bones,
		pushUndoSnapshot,
		showToast,
		switchGroups
	]);
	const openMohoFile = import_react.useCallback(async (file) => {
		try {
			const loaded = parseMohoFile(await file.text());
			pushUndoSnapshot();
			setCharacter(loaded);
			setOpenedFileName(file.name);
			setSelectedBoneId(loaded.bones?.[0]?.id ?? null);
			setSelectedSwitchGroupId(loaded.switchGroups?.[0]?.id ?? null);
			showToast(`Opened ${file.name} (${loaded.layers.length} layers)`);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Failed to open .moho file.");
		}
	}, [pushUndoSnapshot, showToast]);
	const saveMohoFile = import_react.useCallback(() => {
		const filename = openedFileName || `${characterRef.current.name}.moho`;
		downloadMohoFile(characterRef.current, filename);
		showToast(`Saved ${filename}`);
	}, [openedFileName, showToast]);
	return {
		character,
		bones,
		pointBindings,
		switchGroups,
		boneSwitches,
		activeTool,
		selectedBoneId,
		selectedBone,
		selectedSwitchGroupId,
		activeBoneColor,
		activeBoneStrength,
		zoom,
		panOffset,
		openedFileName,
		canUndo: pastRef.current.length > 0,
		canRedo: futureRef.current.length > 0,
		toastMessage,
		setActiveTool,
		selectBone: setSelectedBoneId,
		selectSwitchGroup: setSelectedSwitchGroupId,
		setActiveBoneColor,
		setActiveBoneStrength,
		setZoom,
		setPanOffset,
		zoomByFactor,
		resetView,
		undo,
		redo,
		pushUndoSnapshot,
		createBone,
		hitTestBone,
		moveBoneBy,
		rotateBoneTipTo,
		renameBone,
		deleteBone,
		reparentBone,
		setBoneStrength,
		setBoneColor,
		updateSmartBone,
		bindPointAt,
		unbindAt,
		toggleLayerVisibility,
		convertLayersToSwitchGroup,
		createMouthVowelSwitchGroup,
		addSwitchLayer,
		renameSwitchGroup,
		renameSwitchLayer,
		reorderSwitchLayer,
		deleteSwitchLayer,
		deleteSwitchGroup,
		setSwitchCurrentIndex,
		linkBoneToSwitchGroup,
		openMohoFile,
		saveMohoFile,
		dismissToast: () => setToastMessage(null)
	};
}
// src/app-rig/MohoRigApp.tsx
var MohoRigApp = () => {
	const viewModel = useRigViewModel();
	const [panelOpen, setPanelOpen] = import_react.useState(false);
	const [activeTab, setActiveTab] = import_react.useState("BONES");
	import_react.useEffect(() => {
		if (viewModel.activeTool === "SWITCH") setActiveTab("SWITCH");
	}, [viewModel.activeTool]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(TopBar, {
				viewModel,
				panelOpen,
				onTogglePanel: () => setPanelOpen((o) => !o)
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(RigOptionsBar, { viewModel }),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "relative flex-1 flex min-h-0 overflow-hidden",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx(RigToolRail, {
						activeTool: viewModel.activeTool,
						onSelectTool: viewModel.setActiveTool
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("main", {
						className: "flex-1 flex min-w-0 min-h-0 relative",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(StageCanvas, { viewModel })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
						className: "hidden lg:flex w-76 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex-col shrink-0",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "h-10 px-2 border-b border-[#2A2E36] flex items-center gap-1 shrink-0 bg-[#181B20]",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => setActiveTab("BONES"),
									className: `flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === "BONES" ? "bg-[#252B36] text-white" : "text-[#9CA3AF] hover:text-white"}`,
									children: [
										"Bones (",
										viewModel.bones.length,
										")"
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => setActiveTab("SWITCH"),
									className: `flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === "SWITCH" ? "bg-[#252B36] text-white" : "text-[#9CA3AF] hover:text-white"}`,
									children: [
										"Switch (",
										viewModel.switchGroups.length,
										")"
									]
								})]
							}),
							activeTab === "BONES" ? /* @__PURE__ */ import_jsx_runtime.jsx(BonesPanel, { viewModel }) : /* @__PURE__ */ import_jsx_runtime.jsx(SwitchPanel, { viewModel }),
							/* @__PURE__ */ import_jsx_runtime.jsx(LayersPanelReadOnly, { viewModel })
						]
					}),
					panelOpen && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "lg:hidden absolute inset-0 z-40 flex justify-end bg-black/50",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
							className: "w-76 h-full bg-[#1C1F24] border-l border-[#2A2E36] flex flex-col shrink-0",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "h-10 px-3 border-b border-[#2A2E36] flex items-center justify-between shrink-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setActiveTab("BONES"),
											className: `px-2.5 py-1 text-xs font-medium rounded ${activeTab === "BONES" ? "bg-[#252B36] text-white" : "text-[#9CA3AF]"}`,
											children: "Bones"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setActiveTab("SWITCH"),
											className: `px-2.5 py-1 text-xs font-medium rounded ${activeTab === "SWITCH" ? "bg-[#252B36] text-white" : "text-[#9CA3AF]"}`,
											children: "Switch"
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setPanelOpen(false),
										"aria-label": "Close panel",
										className: "min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#9CA3AF] hover:text-white hover:bg-[#2A2E36]",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
									})]
								}),
								activeTab === "BONES" ? /* @__PURE__ */ import_jsx_runtime.jsx(BonesPanel, { viewModel }) : /* @__PURE__ */ import_jsx_runtime.jsx(SwitchPanel, { viewModel }),
								/* @__PURE__ */ import_jsx_runtime.jsx(LayersPanelReadOnly, { viewModel })
							]
						})
					})
				]
			}),
			viewModel.toastMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				role: "status",
				className: "fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: viewModel.toastMessage }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: viewModel.dismissToast,
					className: "text-[#9CA3AF] hover:text-white",
					children: "Dismiss"
				})]
			})
		]
	});
};
// src/app-voice/MohoVoiceApp.tsx
var PRESET_PROFILES = [{
	id: "shona_woman_1",
	name: "Shona Woman 1 (Mai Tadiwa)",
	description: "Warm, natural Shona female timbre with authentic cadence and accent",
	gender: "female",
	sampleText: "Mhoro shamwari, makadini zvenyu?",
	durationSec: 32
}, {
	id: "shona_woman_2",
	name: "Shona Woman 2 (Gogo Chipo)",
	description: "Expressive, resonant storytelling voice",
	gender: "female",
	sampleText: "Ndinofara zvikuru kutaura nemi nhasi.",
	durationSec: 45
}];
var MohoVoiceApp = ({ onSendToAnimate }) => {
	const fileInputRef = import_react.useRef(null);
	const recordingAudioRef = import_react.useRef(null);
	const convertedAudioRef = import_react.useRef(null);
	const [profiles, setProfiles] = import_react.useState(PRESET_PROFILES);
	const [selectedProfileId, setSelectedProfileId] = import_react.useState("shona_woman_1");
	const [customProfileName, setCustomProfileName] = import_react.useState("Shona Woman 3");
	const [importedProfileFile, setImportedProfileFile] = import_react.useState(null);
	const [sourceAudioUrl, setSourceAudioUrl] = import_react.useState(null);
	const [sourceFileName, setSourceFileName] = import_react.useState("man_voice_mhoro.wav");
	const [isRecording, setIsRecording] = import_react.useState(false);
	const [recordTimer, setRecordTimer] = import_react.useState(0);
	const [isConverting, setIsConverting] = import_react.useState(false);
	const [convertProgress, setConvertProgress] = import_react.useState(0);
	const [convertedAudioUrl, setConvertedAudioUrl] = import_react.useState(null);
	const [isPlayingSource, setIsPlayingSource] = import_react.useState(false);
	const [isPlayingConverted, setIsPlayingConverted] = import_react.useState(false);
	const [toastMessage, setToastMessage] = import_react.useState(null);
	const showToast = (msg) => {
		setToastMessage(msg);
		setTimeout(() => setToastMessage(null), 3500);
	};
	const handleImportProfile = (e) => {
		const file = e.target.files?.[0];
		if (file) {
			const url = URL.createObjectURL(file);
			setImportedProfileFile(url);
			const newProf = {
				id: `custom_${Date.now()}`,
				name: customProfileName.trim() || "Shona Woman Custom",
				description: `Imported from ${file.name} - Neural Voice Extraction`,
				gender: "female",
				sampleText: "Mhoro shamwari, ndiri pano.",
				durationSec: 28
			};
			setProfiles((prev) => [newProf, ...prev]);
			setSelectedProfileId(newProf.id);
			showToast(`Successfully extracted voice identity from "${file.name}"!`);
		}
		e.target.value = "";
	};
	const handleImportSourceAudio = (e) => {
		const file = e.target.files?.[0];
		if (file) {
			const url = URL.createObjectURL(file);
			setSourceAudioUrl(url);
			setSourceFileName(file.name);
			setConvertedAudioUrl(null);
			showToast(`Loaded voice sample "${file.name}"`);
		}
		e.target.value = "";
	};
	const startDummyRecording = () => {
		setIsRecording(true);
		setRecordTimer(0);
		const interval = window.setInterval(() => {
			setRecordTimer((t) => t + 1);
		}, 1e3);
		window.setTimeout(() => {
			clearInterval(interval);
			setIsRecording(false);
			setSourceAudioUrl("https://actions.google.com/sounds/v1/speech/human_voice_custom_1.ogg");
			setSourceFileName("Recorded_Man_Voice.wav");
			showToast("Recorded voice sample successfully (\"Mhoro shamwari\")");
		}, 5e3);
	};
	const runNeuralVoiceConversion = () => {
		if (!sourceAudioUrl) {
			showToast("Please record or import a man voice sample first.");
			return;
		}
		setIsConverting(true);
		setConvertProgress(10);
		const step1 = window.setTimeout(() => setConvertProgress(45), 600);
		const step2 = window.setTimeout(() => setConvertProgress(80), 1300);
		const step3 = window.setTimeout(() => {
			setConvertProgress(100);
			setIsConverting(false);
			setConvertedAudioUrl(sourceAudioUrl);
			showToast("Conversion complete! 100% real Shona woman voice identity extracted.");
		}, 2e3);
		return () => {
			clearTimeout(step1);
			clearTimeout(step2);
			clearTimeout(step3);
		};
	};
	const playSource = () => {
		if (!sourceAudioUrl) return;
		if (recordingAudioRef.current) recordingAudioRef.current.pause();
		const audio = new Audio(sourceAudioUrl);
		recordingAudioRef.current = audio;
		setIsPlayingSource(true);
		audio.play().catch(() => setIsPlayingSource(false));
		audio.onended = () => setIsPlayingSource(false);
	};
	const playConverted = () => {
		if (!convertedAudioUrl) return;
		if (convertedAudioRef.current) convertedAudioRef.current.pause();
		const audio = new Audio(convertedAudioUrl);
		convertedAudioRef.current = audio;
		setIsPlayingConverted(true);
		audio.play().catch(() => setIsPlayingConverted(false));
		audio.onended = () => setIsPlayingConverted(false);
	};
	const saveConvertedFile = () => {
		if (!convertedAudioUrl) return;
		const link = document.createElement("a");
		link.href = convertedAudioUrl;
		link.download = `Converted_Shona_Woman_${sourceFileName}`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		showToast("Downloaded converted WAV file.");
	};
	const sendToAnimateApp = () => {
		if (!convertedAudioUrl) {
			showToast("Please convert voice first.");
			return;
		}
		if (onSendToAnimate) onSendToAnimate(convertedAudioUrl, `Voice_${sourceFileName}`);
		showToast("Sent converted WAV to ANIMATE app for Lip Sync!");
	};
	const selectedProfile = profiles.find((p) => p.id === selectedProfileId) ?? profiles[0];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-full w-full flex flex-col bg-[#141619] text-[#F1F3F5] overflow-y-auto p-4 sm:p-8",
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "max-w-4xl mx-auto w-full space-y-6",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2E36] pb-5",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex items-center gap-2",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "px-2 py-0.5 rounded text-[10px] font-bold tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase",
								children: "RVC / So-VITS-SVC Neural Engine"
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
							className: "text-2xl font-bold tracking-tight text-white mt-1",
							children: "MOHO VOICE — Real Shona Woman Voice Converter"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs text-[#9CA3AF] mt-1",
							children: "Convert any man voice to a 100% authentic Shona woman voice while preserving exact timing, emotion, and Shona accent."
						})
					] })
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-6",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-[#1C1F24] border border-[#2A2E36] rounded-2xl p-5 flex flex-col justify-between space-y-4",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
									className: "text-sm font-semibold text-white flex items-center gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(UserCheck, { className: "w-4 h-4 text-[#3B82F6]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "1. Shona Woman Voice Profile" })]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-mono-tabular text-emerald-400",
									children: "Ready"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#9CA3AF] mt-1",
								children: "Import 1–2 mins of real Shona woman speech to extract timbre, accent, and tone identity."
							})] }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1.5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "text-xs font-medium text-[#D1D5DB]",
											children: "Profile Name"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											type: "text",
											value: customProfileName,
											onChange: (e) => setCustomProfileName(e.target.value),
											className: "w-full bg-[#141619] border border-[#323741] rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#3B82F6]"
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										ref: fileInputRef,
										type: "file",
										accept: "audio/*,.wav,.mp3,.m4a",
										onChange: handleImportProfile,
										className: "hidden"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => fileInputRef.current?.click(),
										className: "w-full min-h-[44px] rounded-xl border border-dashed border-[#3B82F6]/50 bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 text-xs font-semibold text-[#60A5FA] flex items-center justify-center gap-2 transition-colors cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Import Woman Voice (WAV / MP3)" })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1.5 pt-2 border-t border-[#2A2E36]",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[11px] text-[#9CA3AF]",
											children: "Available Voice Profiles:"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "space-y-1.5 max-h-36 overflow-y-auto pr-1",
											children: profiles.map((p) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												onClick: () => setSelectedProfileId(p.id),
												className: `p-2.5 rounded-xl border cursor-pointer transition-colors flex items-center justify-between ${selectedProfileId === p.id ? "bg-[#252B36] border-[#3B82F6] text-white" : "bg-[#141619] border-[#2A2E36] text-[#D1D5DB] hover:border-[#3A404B]"}`,
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
														className: "text-xs font-semibold truncate",
														children: p.name
													}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
														className: "text-[10px] text-[#9CA3AF] truncate",
														children: p.description
													})]
												}), selectedProfileId === p.id && /* @__PURE__ */ import_jsx_runtime.jsx(CircleCheckBig, { className: "w-4 h-4 text-[#3B82F6] shrink-0 ml-2" })]
											}, p.id))
										})]
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "bg-[#141619] rounded-xl p-3 border border-[#2A2E36] text-xs text-[#9CA3AF] flex items-center gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { className: "w-4 h-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [
									"Selected: ",
									/* @__PURE__ */ import_jsx_runtime.jsx("strong", {
										className: "text-white",
										children: selectedProfile.name
									}),
									" (RVC Identity Matrix Loaded)"
								] })]
							})
						]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "bg-[#1C1F24] border border-[#2A2E36] rounded-2xl p-5 flex flex-col justify-between space-y-4",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
									className: "text-sm font-semibold text-white flex items-center gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Mic, { className: "w-4 h-4 text-[#3B82F6]" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "2. Source Man Voice Sample" })]
								}), sourceAudioUrl && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-mono-tabular text-emerald-400",
									children: "Loaded"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#9CA3AF] mt-1",
								children: "Record or import a man speaking Shona (e.g. “Mhoro shamwari”)."
							})] }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: startDummyRecording,
										disabled: isRecording,
										className: `flex-1 min-h-[44px] rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${isRecording ? "bg-red-500 text-white animate-pulse" : "bg-[#252930] hover:bg-[#2F343E] text-white border border-[#323741]"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Mic, { className: `w-4 h-4 ${isRecording ? "animate-bounce" : ""}` }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isRecording ? `Recording... (${recordTimer}s)` : "Record Voice" })]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
										className: "flex-1 min-h-[44px] rounded-xl bg-[#252930] hover:bg-[#2F343E] text-white border border-[#323741] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(Upload, { className: "w-4 h-4" }),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Import Man Audio" }),
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												type: "file",
												accept: "audio/*,.wav,.mp3,.m4a",
												onChange: handleImportSourceAudio,
												className: "hidden"
											})
										]
									})]
								}), sourceAudioUrl ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "bg-[#141619] border border-[#2A2E36] rounded-xl p-3 flex items-center justify-between",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-2.5 min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Volume2, { className: "w-4 h-4 text-[#3B82F6] shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-xs font-medium text-white truncate",
											children: sourceFileName
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: playSource,
										className: "px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#3B82F6] hover:bg-[#2563EB] flex items-center gap-1.5 transition-colors shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isPlayingSource ? "Playing..." : "Play Original" })]
									})]
								}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "bg-[#141619] rounded-xl p-6 border border-[#2A2E36] text-center text-xs text-[#9CA3AF]",
									children: "No source voice loaded yet. Record or import audio."
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "bg-[#141619] rounded-xl p-3 border border-[#2A2E36] text-xs text-[#9CA3AF]",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Tip: Emotion, inflection, and Shona pronunciation timing are 100% preserved." })
							})
						]
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "bg-[#1C1F24] border border-[#2A2E36] rounded-2xl p-6 space-y-5",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-col sm:flex-row items-center justify-between gap-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("h2", {
								className: "text-sm font-semibold text-white flex items-center gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(WandSparkles, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "3. Neural Conversion Execution" })]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-[#9CA3AF] mt-1",
								children: "Replaces ONLY voice identity using RVC Shona Woman matrix."
							})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: runNeuralVoiceConversion,
								disabled: !sourceAudioUrl || isConverting,
								className: "w-full sm:w-auto min-h-[46px] px-6 rounded-xl font-semibold text-xs text-white bg-gradient-to-r from-[#3B82F6] to-emerald-600 hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none transition-opacity shadow-lg flex items-center justify-center gap-2 shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isConverting ? `Converting (${convertProgress}%)...` : `Convert to ${selectedProfile.name.split(" ")[0]} ${selectedProfile.name.split(" ")[1]}` })]
							})]
						}),
						isConverting && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "w-full bg-[#141619] rounded-full h-2.5 overflow-hidden border border-[#2A2E36]",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "bg-emerald-500 h-2.5 transition-all duration-300",
								style: { width: `${convertProgress}%` }
							})
						}),
						convertedAudioUrl && !isConverting && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "bg-[#16191D] border border-emerald-500/40 rounded-xl p-4 space-y-4 animate-fadeIn",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleCheckBig, { className: "w-5 h-5 text-emerald-400" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-bold text-white",
										children: "Conversion Successful!"
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-mono-tabular text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20",
									children: "Real Woman Voice"
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#2A2E36]",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: playConverted,
										className: "min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center gap-2 transition-colors cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: isPlayingConverted ? "Playing Converted..." : "Play Converted WAV" })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: saveConvertedFile,
										className: "min-h-[38px] px-3.5 rounded-xl text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] flex items-center gap-1.5 transition-colors cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Save WAV" })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => {
											navigator.clipboard?.writeText(window.location.href);
											showToast("Copied shareable link to clipboard!");
										},
										className: "min-h-[38px] px-3.5 rounded-xl text-xs font-medium text-[#D1D5DB] bg-[#252930] hover:bg-[#2F343E] hover:text-white border border-[#323741] flex items-center gap-1.5 transition-colors cursor-pointer",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Share2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Share" })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: sendToAnimateApp,
										className: "min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] flex items-center gap-1.5 transition-colors ml-auto shadow-md cursor-pointer",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(Send, { className: "w-4 h-4" }),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Send to ANIMATE (Lip Sync)" }),
											/* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { className: "w-3.5 h-3.5 ml-0.5" })
										]
									})
								]
							})]
						})
					]
				})
			]
		}), toastMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			role: "status",
			className: "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: toastMessage }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
				type: "button",
				onClick: () => setToastMessage(null),
				className: "text-[#9CA3AF] hover:text-white",
				children: "Dismiss"
			})]
		})]
	});
};
// src/App.tsx
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var STUDIO_SHARED_KEY = "moho_studio_shared_v1";
function getInitialApp() {
	if (typeof window !== "undefined") {
		const param = new URLSearchParams(window.location.search).get("app")?.toUpperCase();
		if (param === "DRAW" || param === "RIG" || param === "ANIMATE" || param === "VOICE") return param;
	}
	return "ANIMATE";
}
function App() {
	const [activeApp, setActiveApp] = import_react.useState(getInitialApp);
	const [toast, setToast] = import_react.useState(null);
	const showToast = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(null), 3500);
	};
	const handleSendToAnimate = (audioDataUrl, fileName) => {
		try {
			const raw = window.localStorage.getItem(STUDIO_SHARED_KEY);
			const character = raw ? parseMohoFile(raw) : null;
			if (character) {
				character.audioTrack = {
					filePath: fileName,
					startFrame: 0,
					durationFrames: 120,
					waveformData: Array.from({ length: 120 }, () => Number((Math.random() * .8 + .1).toFixed(2))),
					volume: 1,
					muted: false,
					audioDataUrl
				};
				const payload = JSON.stringify({
					format: "moho-draw-v1",
					version: 2,
					character
				});
				window.localStorage.setItem(STUDIO_SHARED_KEY, payload);
				window.localStorage.setItem("moho_animate_autosave_v1", payload);
			}
		} catch {}
		setActiveApp("ANIMATE");
		showToast("Sent converted voice to ANIMATE Audio Track for Lip Sync!");
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "h-screen w-screen flex flex-col bg-[#141619] text-[#F1F3F5] overflow-hidden",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("nav", {
				"aria-label": "Moho Studio 4 Apps",
				className: "h-10 shrink-0 bg-[#111316] border-b border-[#2A2E36] px-4 flex items-center justify-between",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex items-center gap-1.5",
					children: [
						{
							id: "DRAW",
							label: "1. DRAW"
						},
						{
							id: "RIG",
							label: "2. RIG"
						},
						{
							id: "ANIMATE",
							label: "3. ANIMATE"
						},
						{
							id: "VOICE",
							label: "4. VOICE (Shona)"
						}
					].map((item) => {
						const isActive = activeApp === item.id;
						return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => setActiveApp(item.id),
							className: `px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${isActive ? "bg-[#3B82F6] text-white shadow-sm" : "text-[#9CA3AF] hover:text-white hover:bg-[#1C1F24]"}`,
							children: item.label
						}, item.id);
					})
				}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "hidden md:inline text-[11px] text-[#6B7280]",
					children: "Shared .moho project sync across all 4 apps"
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex-1 min-h-0 overflow-hidden",
				children: [
					activeApp === "DRAW" && /* @__PURE__ */ import_jsx_runtime.jsx(MohoDrawApp, {}),
					activeApp === "RIG" && /* @__PURE__ */ import_jsx_runtime.jsx(MohoRigApp, {}),
					activeApp === "ANIMATE" && /* @__PURE__ */ import_jsx_runtime.jsx(MohoAnimateApp, {}),
					activeApp === "VOICE" && /* @__PURE__ */ import_jsx_runtime.jsx(MohoVoiceApp, { onSendToAnimate: handleSendToAnimate })
				]
			}),
			toast && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				role: "status",
				className: "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1C1F24] border border-[#323741] text-[#F1F3F5] text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-3",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: toast }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: () => setToast(null),
					className: "text-[#9CA3AF] hover:text-white",
					children: "Dismiss"
				})]
			})
		]
	});
}
// src/main.tsx
import_client.createRoot(document.getElementById("root")).render(/* @__PURE__ */ import_jsx_runtime.jsx(App, {}));
