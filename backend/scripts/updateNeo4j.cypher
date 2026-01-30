// Update all products with aws_config in Neo4j
// Stored as JSON strings (Neo4j doesn't support nested objects)

// EC2 Products - Firewalls (t3.xlarge)
MATCH (p:Product {product_id: 1}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"15-20 minutes","installation_script":"juniper-srx-series-install.sh","required_ports":[22,80,443,8080]}';
MATCH (p:Product {product_id: 3}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"15-20 minutes","installation_script":"palo-alto-pa-series-install.sh","required_ports":[22,80,443,8080]}';
MATCH (p:Product {product_id: 5}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"15-20 minutes","installation_script":"fortinet-fortigate-install.sh","required_ports":[22,80,443,8080]}';
MATCH (p:Product {product_id: 34}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"15-20 minutes","installation_script":"cisco-secure-firewall-firepower-install.sh","required_ports":[22,80,443,8080]}';

// SaaS Products
MATCH (p:Product {product_id: 2}) SET p.aws_config = '{"service_type":"saas","website":"https://www.mist.com","setup_instructions":"Register for Juniper Mist AI cloud service"}';
MATCH (p:Product {product_id: 4}) SET p.aws_config = '{"service_type":"saas","website":"https://www.paloaltonetworks.com/cortex/cortex-xdr","setup_instructions":"Sign up via Palo Alto Networks portal and configure cloud-based XDR"}';
MATCH (p:Product {product_id: 32}) SET p.aws_config = '{"service_type":"saas","website":"https://www.robustintelligence.com","setup_instructions":"Contact vendor for cloud-based AI security platform"}';

// EC2 Products - SIEM (t3.xlarge)
MATCH (p:Product {product_id: 6}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"18-25 minutes","installation_script":"fortinet-fortianalyzer-install.sh","required_ports":[514,1514,443,5601]}';
MATCH (p:Product {product_id: 7}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"18-25 minutes","installation_script":"wazuh-install.sh","required_ports":[1514,1515,55000,443,9200]}';
MATCH (p:Product {product_id: 8}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"20-30 minutes","installation_script":"security-onion-install.sh","required_ports":[443,9200,5601,7760]}';

// EC2 Products - IDS/IPS (t3.large)
MATCH (p:Product {product_id: 10}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"12-18 minutes","installation_script":"suricata-install.sh","required_ports":[22,443]}';
MATCH (p:Product {product_id: 11}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"12-18 minutes","installation_script":"snort-install.sh","required_ports":[22,443]}';
MATCH (p:Product {product_id: 12}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"15-20 minutes","installation_script":"zeek-install.sh","required_ports":[22,443,47760]}';

// EC2 Products - HIDS (t3.medium)
MATCH (p:Product {product_id: 9}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"10-15 minutes","installation_script":"ossec-install.sh","required_ports":[1514,1515]}';

// EC2 Products - Vulnerability Scanners (t3.large)
MATCH (p:Product {product_id: 13}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"12-18 minutes","installation_script":"openvas-install.sh","required_ports":[443,9392]}';

// EC2 Products - Network Scanners (t3.medium)
MATCH (p:Product {product_id: 14}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"8-12 minutes","installation_script":"nmap-install.sh","required_ports":[22]}';
MATCH (p:Product {product_id: 15}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"8-12 minutes","installation_script":"nikto-install.sh","required_ports":[22]}';

// EC2 Products - Incident Response (t3.medium)
MATCH (p:Product {product_id: 16}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"12-18 minutes","installation_script":"thehive-install.sh","required_ports":[9000,443]}';
MATCH (p:Product {product_id: 17}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"12-18 minutes","installation_script":"misp-install.sh","required_ports":[80,443]}';

// EC2 Products - Penetration Testing
MATCH (p:Product {product_id: 18}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"10-15 minutes","installation_script":"metasploit-framework-install.sh","required_ports":[22,443]}';
MATCH (p:Product {product_id: 19}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.xlarge","deployment_time":"15-20 minutes","installation_script":"kali-linux-install.sh","required_ports":[22,5900]}';

// EC2 Products - Antivirus & Malware (t3.medium)
MATCH (p:Product {product_id: 20}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"8-12 minutes","installation_script":"clamav-install.sh","required_ports":[3310]}';
MATCH (p:Product {product_id: 21}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"8-12 minutes","installation_script":"yara-install.sh","required_ports":[22]}';

// EKS Products - Container Security
MATCH (p:Product {product_id: 22}) SET p.aws_config = '{"service_type":"eks","kubernetes_version":"1.29","use_fargate":false,"deployment_time":"10-15 minutes","helm_chart":"falco","requires_daemonset":true,"privileged":true}';
MATCH (p:Product {product_id: 23}) SET p.aws_config = '{"service_type":"eks","kubernetes_version":"1.29","use_fargate":false,"deployment_time":"8-12 minutes","helm_chart":"trivy","requires_daemonset":false}';
MATCH (p:Product {product_id: 24}) SET p.aws_config = '{"service_type":"eks","kubernetes_version":"1.29","use_fargate":false,"deployment_time":"8-12 minutes","helm_chart":"clair","requires_daemonset":false}';
MATCH (p:Product {product_id: 25}) SET p.aws_config = '{"service_type":"eks","kubernetes_version":"1.29","use_fargate":false,"deployment_time":"10-15 minutes","helm_chart":"kube-bench","requires_daemonset":true}';

// EC2 Products - IAM (t3.medium)
MATCH (p:Product {product_id: 26}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"15-20 minutes","installation_script":"keycloak-install.sh","required_ports":[80,443,389,636]}';
MATCH (p:Product {product_id: 27}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"15-20 minutes","installation_script":"freeipa-install.sh","required_ports":[80,443,389,636]}';

// EC2 Products - IPS & WAF (t3.medium)
MATCH (p:Product {product_id: 28}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"8-12 minutes","installation_script":"fail2ban-install.sh","required_ports":[22]}';
MATCH (p:Product {product_id: 29}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"10-15 minutes","installation_script":"modsecurity-install.sh","required_ports":[80,443]}';

// EC2 Products - Firewall (t3.large)
MATCH (p:Product {product_id: 30}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"12-18 minutes","installation_script":"pfsense-install.sh","required_ports":[22,80,443]}';

// EC2 Products - DFIR (t3.large)
MATCH (p:Product {product_id: 31}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.large","deployment_time":"15-20 minutes","installation_script":"velociraptor-install.sh","required_ports":[8000,8889]}';

// EC2 Products - AI Security (t3.medium)
MATCH (p:Product {product_id: 33}) SET p.aws_config = '{"service_type":"ec2","ami_id":"ami-0c55b159cbfafe1f0","instance_type":"t3.medium","deployment_time":"10-15 minutes","installation_script":"adversarial-robustness-toolbox-art-install.sh","required_ports":[8888,6006]}';
