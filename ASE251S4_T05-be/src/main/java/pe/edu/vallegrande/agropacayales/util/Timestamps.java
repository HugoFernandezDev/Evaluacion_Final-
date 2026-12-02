package pe.edu.vallegrande.agropacayales.util;

import java.time.LocalDateTime;

public final class Timestamps {

    private Timestamps() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now();
    }
}
