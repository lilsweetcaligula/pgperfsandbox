import PgPool from "pg-pool"

process.setMaxListeners(1e3)

// NOTE:
// You must terminate the process manually, e.g. <C-C> to trigger rollback of open transactions
//


async function main() {
	const num_attempts = 2

	const pg_pool = new PgPool({
		host: '0.0.0.0',
		port: 5466,
		user: 'postgres',
		password: 'postgres',
		database: 'postgres',
		max: 2,
		idleTimeoutMillis: 60e3,
		connectionTimeoutMillis: 20e3, // return an error after 20 seconds if connection could not be established
	})

	await Promise.all(Array.from({ length: num_attempts }).map(async (_value, i) => {
		const pg_client = await pg_pool.connect()
		console.dir('Connected to Postgres...')
		
		if (i + 1 === num_attempts) {
			console.dir('selecting...')

			const response = await pg_client.query("select * from my_precious")
			console.dir(response.rows)

			console.dir('OK')
		} else {
			await pg_client.query('BEGIN TRANSACTION')

			process.once('SIGINT', async () => {
				console.dir('rolling back transaction...')

				await pg_client.query('ROLLBACK')
				await pg_client.end()
			})
		}
	}))
}

main()
