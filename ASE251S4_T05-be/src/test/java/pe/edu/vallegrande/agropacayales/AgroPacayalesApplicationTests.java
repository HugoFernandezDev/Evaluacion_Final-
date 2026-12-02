package pe.edu.vallegrande.agropacayales;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(classes = AgroPacayalesApplication.class, properties = "spring.data.mongodb.uri=mongodb://localhost:27017/test")
class AgroPacayalesApplicationTests {

    @Test
    void contextLoads() {
    }
}
