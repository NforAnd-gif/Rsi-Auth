SELECT
    session_id,
    net_transport,
    local_net_address,
    local_tcp_port,
    client_net_address
FROM sys.dm_exec_connections
WHERE session_id = @@SPID;