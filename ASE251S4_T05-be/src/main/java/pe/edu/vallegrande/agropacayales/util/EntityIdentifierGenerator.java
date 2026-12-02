package pe.edu.vallegrande.agropacayales.util;

import java.util.concurrent.ThreadLocalRandom;

public final class EntityIdentifierGenerator {

    public static final int DEFAULT_RANDOM_CODE_SPAN = 900;
    public static final int DEFAULT_RANDOM_CODE_OFFSET = 100;

    private EntityIdentifierGenerator() {
    }

    public static long generateRandomCode() {
        return ThreadLocalRandom.current().nextLong(DEFAULT_RANDOM_CODE_OFFSET, DEFAULT_RANDOM_CODE_OFFSET + DEFAULT_RANDOM_CODE_SPAN);
    }
}
