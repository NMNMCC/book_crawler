import pino from "pino"

// Create global logger instance
const isDevelopment = Deno.env.get("DENO_ENV") !== "production"

export const logger = pino({
	level: Deno.env.get("LOG_LEVEL") || (isDevelopment ? "debug" : "info"),
	...(isDevelopment && {
		transport: {
			target: "pino-pretty",
			options: {
				colorize: true,
				translateTime: "SYS:standard",
				ignore: "pid,hostname",
				singleLine: false,
			},
		},
	}),
})

// Create child logger for different modules
export const createLogger = (name: string) => {
	return logger.child({module: name})
}
