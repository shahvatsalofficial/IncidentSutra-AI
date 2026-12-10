// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Stack fingerprint rules. Each rule is [product, display name, category, banner, signature].
// banner: regex with one capture group for a version, only matched where a version is printed as a banner.
// signature: regex that proves the component is present without printing a version.
// A product name appearing in free text is never a match on its own.
const V = '(\\d{1,4}(?:\\.\\d{1,4}){1,3})';
const b = (head, tail = '') => new RegExp(`(?:${head})${V}${tail}`, 'i');

export const FINGERPRINTS = [
  // Languages and runtimes
  ['nodejs', 'Node.js', 'runtime', b('\\bNode(?:\\.js)?[ /]v?'), /\bnode:internal\/|\bERR_[A-Z_]{4,40}\b|\bUnhandledPromiseRejection/],
  ['python', 'Python', 'runtime', b('\\bPython[ /]'), /Traceback \(most recent call last\)|\bModuleNotFoundError\b/],
  ['java', 'Java', 'runtime', b('\\b(?:OpenJDK|Java HotSpot|Temurin|java version) ?(?:Runtime Environment[^\\n\\d]{0,40})?\\(?"?(?:build )?'), /\bException in thread "|\bat (?:java|javax|jdk)\.[a-z.]+\(|\bjava\.lang\.[A-Za-z]+(?:Exception|Error)\b/],
  ['dotnet', '.NET', 'runtime', b('\\.NET (?:Core |Runtime )?'), /\bSystem\.[A-Za-z.]+Exception\b|\bUnhandled exception\. System\./],
  ['go', 'Go', 'runtime', b('\\bgo(?: version go)?'), /\bgoroutine \d+ \[|\bpanic: runtime error:/],
  ['php', 'PHP', 'runtime', b('\\bPHP[ /]'), /\bPHP (?:Fatal error|Warning|Parse error):/],
  ['ruby', 'Ruby', 'runtime', b('\\bruby[ /]'), /\.rb:\d+:in [`']|\bNoMethodError\b/],
  ['rust', 'Rust', 'runtime', b('\\brustc '), /\bthread '[^']{1,40}' panicked at\b/],
  // Frameworks
  ['spring-framework', 'Spring', 'framework', b('\\bSpring(?: Boot)?(?: Framework)? ?\\(?v?'), /\borg\.springframework\.[a-z.]+/],
  ['django', 'Django', 'framework', b('\\bDjango(?: version)?[ /]'), /\bdjango\.(?:core|db|http)\.[a-z.]+/],
  ['rails', 'Ruby on Rails', 'framework', b('\\bRails[ /]'), /\bActionController::|\bActiveRecord::[A-Z][A-Za-z]+/],
  ['laravel', 'Laravel', 'framework', b('\\bLaravel[ /]'), /\bIlluminate\\[A-Za-z\\]+/],
  ['express', 'Express', 'framework', b('\\bexpress[ @/]v?'), /\bat Layer\.handle \[as handle_request\]/],
  ['nextjs', 'Next.js', 'framework', b('\\bNext\\.js[ /]v?'), /\bnext\/dist\/server\//],
  ['aspnet', 'ASP.NET', 'framework', b('\\bASP\\.NET(?: Core)?[ /]'), /\bMicrosoft\.AspNetCore\.[A-Za-z.]+/],
  ['flask', 'Flask', 'framework', b('\\bFlask[ /]'), /\bwerkzeug\.exceptions\.[A-Za-z]+/],
  ['fastapi', 'FastAPI', 'framework', b('\\bFastAPI[ /]'), /\bfastapi\.exceptions\.[A-Za-z]+/],
  ['log4j', 'Apache Log4j', 'library', b('\\blog4j(?:-core)?[ -/]'), /\borg\.apache\.logging\.log4j\.[a-z.]+/],
  ['openssl', 'OpenSSL', 'library', b('\\bOpenSSL[ /]'), /\bSSL routines:[A-Za-z_]+:[a-z ]+/],
  // Web servers and proxies
  ['nginx', 'nginx', 'proxy', b('\\bnginx[ /]'), /\bupstream timed out \(110: Connection timed out\)|\bnginx: \[(?:emerg|alert|crit|error)\]/],
  ['apache-http-server', 'Apache HTTP Server', 'proxy', b('\\bApache(?: HTTP Server)?[ /]'), /\bAH\d{5}: /],
  ['envoy', 'Envoy', 'proxy', b('\\benvoy[ /]v?'), /\bupstream_reset_before_response_started\b|\bresponse_flags: ?(?:UF|UH|UO|URX)\b/],
  ['haproxy', 'HAProxy', 'proxy', b('\\bHAProxy(?: version)?[ /]v?'), /\bhaproxy\[\d+\]: /],
  ['traefik', 'Traefik', 'proxy', b('\\bTraefik[ /]v?'), /\btraefik\.(?:http|tcp)\.[a-z]+/],
  ['caddy', 'Caddy', 'proxy', b('\\bCaddy[ /]v?'), /\bhttp\.log\.access\b/],
  ['tomcat', 'Apache Tomcat', 'proxy', b('\\bApache Tomcat[ /]'), /\borg\.apache\.catalina\.[A-Za-z.]+/],
  ['iis', 'Microsoft IIS', 'proxy', b('\\bMicrosoft-IIS/'), /\bW3SVC\d+\b/],
  // Containers and orchestrators
  ['docker-engine', 'Docker', 'orchestrator', b('\\bDocker (?:version|Engine)[ ,]*v?'), /\bdockerd\[\d+\]|\bcontainerd\[\d+\]/],
  ['kubernetes', 'Kubernetes', 'orchestrator', b('\\bKubernetes v?|\\bGitVersion:"v'), /\bCrashLoopBackOff\b|\bOOMKilled\b|\bImagePullBackOff\b|\bFailedScheduling\b/],
  ['ecs', 'Amazon ECS', 'orchestrator', null, /\bservice \S+ was unable to place a task\b|\becs-agent\b|\bAmazon ECS\b/],
  ['nomad', 'HashiCorp Nomad', 'orchestrator', b('\\bNomad v?'), /\bnomad\.client\.[a-z_]+|\bnomad\[\d+\]/],
  ['istio', 'Istio', 'orchestrator', b('\\bistio(?:d|-proxy)?[ /]v?'), /\bistio-proxy\b|\bistiod\b/],
  // Databases and data systems
  ['postgresql', 'PostgreSQL', 'database', b('\\bPostgreSQL[ ]v?'), /\borg\.postgresql\.util\.PSQLException|\bFATAL: +(?:remaining connection slots|password authentication failed)|\bpsycopg2?\.[A-Za-z.]+Error\b|\bpg_[a-z_]+\b.*ERROR:/],
  ['mysql', 'MySQL', 'database', b('\\bMySQL(?: Community Server)?[ /]v?|\\bmysqld[^\\n]{0,30}Ver '), /\bERROR 1\d{3} \([0-9A-Z]{5}\)|\bcom\.mysql\.cj\.jdbc\.[A-Za-z.]+|\bmysqld\[\d+\]/],
  ['mariadb', 'MariaDB', 'database', b('\\bMariaDB[ /-]v?'), /\bmariadbd?\[\d+\]|\bMariaDB server\b/],
  ['mssqlserver', 'SQL Server', 'database', b('\\bMicrosoft SQL Server (?:\\d{4} )?\\(RTM[^)]*\\) - '), /\bMsg \d{3,5}, Level \d{1,2}, State \d{1,3}\b|\bcom\.microsoft\.sqlserver\.jdbc\./],
  ['oracle-database', 'Oracle Database', 'database', b('\\bOracle Database \\d{1,2}[cgi] [^\\n]{0,40}Release '), /\bORA-\d{5}:/],
  ['sqlite', 'SQLite', 'database', b('\\bSQLite(?: version)?[ /]'), /\bsqlite3\.(?:OperationalError|DatabaseError)\b|\bdatabase is locked\b/],
  ['mongodb', 'MongoDB', 'database', b('\\bMongoDB(?: server)?[ /]v?|\\bdb version v'), /\bMongoServerError\b|\bMongoNetworkError\b|\bMongoTimeoutError\b/],
  ['redis', 'Redis', 'database', b('\\bRedis(?: server)?(?: version)?[ =/]v?=?'), /\bredis\.exceptions\.[A-Za-z]+|\bMISCONF Redis\b|\bio\.lettuce\.core\.[A-Za-z.]+|\bERR max number of clients reached\b/],
  ['valkey', 'Valkey', 'database', b('\\bValkey(?: server)?[ =/]v?'), /\bvalkey-server\b/],
  ['memcached', 'Memcached', 'database', b('\\bmemcached[ /]v?'), /\bSERVER_ERROR out of memory storing object\b/],
  ['cassandra', 'Apache Cassandra', 'database', b('\\bCassandra[ /]v?'), /\bcom\.datastax\.[a-z.]+|\bNoHostAvailableException\b/],
  ['scylladb', 'ScyllaDB', 'database', b('\\bScylla(?:DB)?[ /]v?'), /\bscylla\[\d+\]/],
  ['dynamodb', 'Amazon DynamoDB', 'database', null, /\bProvisionedThroughputExceededException\b|\bThrottlingException: .*DynamoDB\b/],
  ['cosmosdb', 'Azure Cosmos DB', 'database', null, /\bRequestRateTooLarge\b|\bCosmosException\b|\bMicrosoft\.Azure\.Cosmos\b/],
  ['firestore', 'Google Firestore', 'database', null, /\bgoogle\.firestore\.v1\.Firestore\b|\bFirestoreException\b/],
  ['elasticsearch', 'Elasticsearch', 'database', b('\\bElasticsearch[ /]v?|\\belasticsearch\\]\\[[^\\]]{0,40}\\] version\\[?'), /\bcluster_block_exception\b|\bEsRejectedExecutionException\b|\bElasticsearchStatusException\b/],
  ['opensearch', 'OpenSearch', 'database', b('\\bOpenSearch[ /]v?'), /\bOpenSearchStatusException\b|\borg\.opensearch\.[a-z.]+/],
  ['clickhouse', 'ClickHouse', 'database', b('\\bClickHouse(?: server)? version v?'), /\bDB::Exception:|\bClickHouseException\b/],
  ['snowflake', 'Snowflake', 'database', null, /\bsnowflake\.connector\.errors\.[A-Za-z]+|\bnet\.snowflake\.client\.jdbc\./],
  ['bigquery', 'Google BigQuery', 'database', null, /\bgoogle\.cloud\.bigquery\b|\bBigQueryException\b|\bquotaExceeded\b.*bigquery/i],
  ['kafka', 'Apache Kafka', 'queue', b('\\bkafka(?:_| |-)(?:\\d{1,2}\\.\\d{1,2}-)?v?|\\bKafka version[: ]+'), /\borg\.apache\.kafka\.[a-z.]+|\bLEADER_NOT_AVAILABLE\b|\bNotLeaderOrFollowerException\b/],
  ['rabbitmq', 'RabbitMQ', 'queue', b('\\bRabbitMQ[ /]v?'), /\bPRECONDITION_FAILED - |\bAMQPConnectionError\b|\bconnection_closed_abruptly\b/],
  ['nats-server', 'NATS', 'queue', b('\\bnats-server(?:\\[\\d+\\])?:? Starting nats-server version v?|\\bnats-server v?'), /\bnats: no servers available for connection\b|\bnats\.errors\.[A-Za-z]+/],
  ['pulsar', 'Apache Pulsar', 'queue', b('\\bPulsar(?: broker)? version[: ]+|\\bapache-pulsar[ /-]v?'), /\borg\.apache\.pulsar\.[a-z.]+|\bPulsarClientException\b/],
  ['etcd', 'etcd', 'database', b('\\betcd(?:d)?[ /]v?|\\betcd Version: '), /\betcdserver: [a-z ]+|\brpc error: .*etcdserver\b/],
  ['neo4j', 'Neo4j', 'database', b('\\bNeo4j[ /]v?'), /\bNeo\.(?:ClientError|TransientError|DatabaseError)\.[A-Za-z.]+/],
  ['cockroachdb', 'CockroachDB', 'database', b('\\bCockroachDB (?:CCL |OSS )?v?'), /\bERROR: restart transaction: TransactionRetryWithProtoRefreshError\b|\bcockroach\[\d+\]/],
  ['tidb', 'TiDB', 'database', b('\\bTiDB[ -/]v?|\\bVersion: ?5\\.7\\.25-TiDB-v'), /\bPD server timeout\b|\bregion is unavailable\b|\btikv\[\d+\]/],
  ['influxdb', 'InfluxDB', 'database', b('\\bInfluxDB[ /]v?|\\binfluxd[^\\n]{0,20}version=v?'), /\bpartial write: field type conflict\b/],
  ['timescaledb', 'TimescaleDB', 'database', b('\\bTimescaleDB[ /]v?'), /\btimescaledb(?:_information)?\.[a-z_]+/],
  // Operating systems
  ['ubuntu', 'Ubuntu', 'os', b('\\bUbuntu '), /\bubuntu-(?:advantage|pro)\b/],
  ['debian', 'Debian', 'os', b('\\bDebian (?:GNU/Linux )?'), /\bdpkg: error processing package\b/],
  ['rhel', 'Red Hat Enterprise Linux', 'os', b('\\bRed Hat Enterprise Linux (?:Server )?(?:release )?'), /\brhsmcertd\[\d+\]/],
  ['windows-server', 'Windows Server', 'os', /\bWindows Server (20(?:08|12|16|19|22|25))\b/i, /\bMicrosoft-Windows-[A-Za-z-]+\/Operational\b/]
];

export const FINGERPRINT_COUNT = FINGERPRINTS.length;
