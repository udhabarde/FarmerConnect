package com.example.farmersApp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;

import java.util.TimeZone;

@SpringBootApplication(exclude = {DataSourceAutoConfiguration.class})
public class FarmersAppApplication {

	public static void main(String[] args) {
		useCurrentTimeZoneName();
		SpringApplication.run(FarmersAppApplication.class, args);
	}

	/**
	 * The PostgreSQL JDBC driver sends the JVM's default time zone to the server when it connects.
	 * On a machine set to India time the JVM reports the old name "Asia/Calcutta", which current
	 * PostgreSQL versions reject ("invalid value for parameter TimeZone"), so no database connection
	 * can be opened. "Asia/Kolkata" is the same zone under its current name.
	 */
	private static void useCurrentTimeZoneName() {
		if ("Asia/Calcutta".equals(TimeZone.getDefault().getID())) {
			TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
		}
	}

}
